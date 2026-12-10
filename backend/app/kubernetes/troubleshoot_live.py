"""Live Kubernetes API enrichment for troubleshooting (read-only)."""

from __future__ import annotations

from typing import Any

import structlog

from app.kubernetes.collector import _serialize_pod
from app.kubernetes.connectors.base import ClusterConnector

logger = structlog.get_logger(__name__)


async def enrich_pod_diagnosis_live(
    connector: ClusterConnector,
    namespace: str,
    pod_name: str,
    investigation: dict[str, Any],
) -> dict[str, Any]:
    """Fetch fresh pod status, warning events, and log tails (read-only)."""
    errors: list[str] = []
    try:
        api = connector.get_api_client()
        core = api.CoreV1Api()
        pod = core.read_namespaced_pod(pod_name, namespace, _request_timeout=20)
        fresh_pod = _serialize_pod(pod)
    except Exception as exc:
        logger.warning("troubleshoot_read_pod_failed", error=str(exc)[:200])
        errors.append(f"Could not refresh pod status: {exc}")
        fresh_pod = None

    pod_events: list[dict[str, Any]] = []
    try:
        api = connector.get_api_client()
        core = api.CoreV1Api()
        listed = core.list_namespaced_event(
            namespace=namespace,
            field_selector=f"involvedObject.name={pod_name}",
            _request_timeout=20,
        )
        for ev in sorted(
            listed.items,
            key=lambda e: (e.last_timestamp or e.event_time or e.metadata.creation_timestamp),
            reverse=True,
        )[:20]:
            pod_events.append(
                {
                    "timestamp": (
                        ev.last_timestamp.isoformat()
                        if ev.last_timestamp
                        else (ev.event_time.isoformat() if ev.event_time else None)
                    ),
                    "namespace": ev.metadata.namespace,
                    "resource": f"{ev.involved_object.kind}/{ev.involved_object.name}"
                    if ev.involved_object
                    else None,
                    "reason": ev.reason,
                    "message": ev.message,
                    "severity": ev.type or "Normal",
                    "count": ev.count,
                }
            )
    except Exception as exc:
        logger.warning("troubleshoot_read_events_failed", error=str(exc)[:200])
        errors.append(f"Could not list pod events: {exc}")

    log_excerpts: list[dict[str, Any]] = []
    if fresh_pod:
        try:
            core = connector.get_api_client().CoreV1Api()
            for c in fresh_pod.get("containers") or []:
                cname = str(c.get("name") or "")
                if not cname:
                    continue
                text = ""
                for previous in (False, True):
                    try:
                        text = core.read_namespaced_pod_log(
                            pod_name,
                            namespace,
                            container=cname,
                            previous=previous,
                            tail_lines=50,
                            _request_timeout=20,
                        )
                        if text and text.strip():
                            log_excerpts.append(
                                {
                                    "container": cname,
                                    "previous": previous,
                                    "lines": text.strip().splitlines()[-25:],
                                }
                            )
                            break
                    except Exception:
                        continue
        except Exception as exc:
            errors.append(f"Could not read container logs: {exc}")

    merged = dict(investigation)
    evidence = dict(merged.get("evidence") or {})
    if fresh_pod:
        evidence["pod"] = fresh_pod
        evidence["containers"] = fresh_pod.get("containers") or []
        merged["affected_resources"] = [
            {
                "namespace": namespace,
                "name": pod_name,
                "phase": fresh_pod.get("status"),
                "signal": fresh_pod.get("status_reason"),
                "readiness": _readiness_label(fresh_pod),
                "restarts": fresh_pod.get("restart_count"),
                "node": fresh_pod.get("node"),
            }
        ]
    if pod_events:
        evidence["events"] = pod_events
    if log_excerpts:
        evidence["log_excerpts"] = log_excerpts

    merged["evidence"] = evidence
    merged["data_source"] = "live_api"
    merged["answer"], merged["root_cause"], merged["recommended_remediation"] = _synthesize_pod_answer(
        fresh_pod,
        pod_events,
        log_excerpts,
        namespace,
        pod_name,
    )
    if errors:
        merged["tool_errors"] = list(merged.get("tool_errors") or []) + errors
    return merged


def _readiness_label(pod: dict[str, Any]) -> str:
    containers = pod.get("containers") or []
    if not containers:
        return "unknown"
    ready = sum(1 for c in containers if c.get("ready"))
    return f"{ready}/{len(containers)}"


def _synthesize_pod_answer(
    pod: dict[str, Any] | None,
    events: list[dict[str, Any]],
    log_excerpts: list[dict[str, Any]],
    namespace: str,
    pod_name: str,
) -> tuple[str, dict[str, Any], dict[str, Any] | None]:
    """Build answer text from observed API evidence."""
    if not pod:
        summary = (
            f"Pod **{namespace}/{pod_name}** could not be re-read from the API. "
            "Check permissions (get/list pods, events, logs) and cluster connectivity."
        )
        return summary, {"status": "insufficient_evidence", "summary": summary}, None

    phase = pod.get("status")
    signal = pod.get("status_reason") or "Unknown"
    parts = [
        f"Pod **{namespace}/{pod_name}** phase is **{phase}**; primary container signal: **{signal}**.",
    ]

    container_lines: list[str] = []
    for c in pod.get("containers") or []:
        detail = [f"**{c.get('name')}**"]
        if c.get("waiting_reason"):
            detail.append(f"waiting={c['waiting_reason']}")
            if c.get("waiting_message"):
                detail.append(f"({c['waiting_message'][:200]})")
        if c.get("terminated_reason"):
            detail.append(
                f"last_terminated={c['terminated_reason']} exit={c.get('terminated_exit_code')}"
            )
            if c.get("terminated_message"):
                detail.append(f"({c['terminated_message'][:200]})")
        if c.get("last_terminated_reason"):
            detail.append(
                f"previous={c['last_terminated_reason']} exit={c.get('last_terminated_exit_code')}"
            )
        container_lines.append(" ".join(detail))

    if container_lines:
        parts.append("Containers: " + "; ".join(container_lines))

    warning_events = [e for e in events if str(e.get("severity", "")).lower() == "warning"][:5]
    if warning_events:
        parts.append("Recent warning events:")
        for e in warning_events:
            msg = (e.get("message") or "").strip()
            parts.append(f"- **{e.get('reason')}**: {msg[:400]}")

    suggestions: list[str] = []
    remediation_cmds = [
        f"kubectl describe pod -n {namespace} {pod_name}",
        f"kubectl logs -n {namespace} {pod_name} --all-containers --tail=80",
        f"kubectl logs -n {namespace} {pod_name} --all-containers --previous --tail=80",
    ]

    all_containers = pod.get("containers") or []
    if any(c.get("terminated_reason") == "OOMKilled" or c.get("last_terminated_reason") == "OOMKilled" for c in all_containers):
        suggestions.append("Container was **OOMKilled** — raise memory limits/requests or fix a memory leak.")
    if signal in ("ImagePullBackOff", "ErrImagePull"):
        suggestions.append("Fix **image pull**: verify image tag, registry auth (imagePullSecrets), and network.")
    if signal == "CrashLoopBackOff":
        if log_excerpts:
            last_lines = log_excerpts[-1].get("lines") or []
            if last_lines:
                parts.append("Log tail (last lines):")
                for line in last_lines[-8:]:
                    parts.append(f"  `{line[:300]}`")
                suggestions.append("Use the log tail above to fix the application error causing exit/restart.")
            else:
                suggestions.append("Fetch **previous** container logs — the process likely exits immediately on start.")
        else:
            suggestions.append(
                "Logs were not returned (RBAC or empty). Run `kubectl logs ... --previous` as cluster admin."
            )
        suggestions.append("Check **liveness/readiness probes** — failing probes can restart a healthy container.")
    if any("probe" in (e.get("message") or "").lower() for e in events):
        suggestions.append("Event messages mention probes — verify probe path, port, and initialDelaySeconds.")

    if suggestions:
        parts.append("Suggested next steps:")
        for s in suggestions:
            parts.append(f"- {s}")

    answer = "\n\n".join(parts)
    root = {
        "status": "confirmed" if warning_events or log_excerpts or signal in ("CrashLoopBackOff", "Failed") else "suspected",
        "summary": answer,
    }
    remediation = {
        "action": "diagnose_with_kubectl",
        "commands": remediation_cmds,
        "suggestions": suggestions,
        "risk": "read_only",
        "approval_required": False,
    }
    return answer, root, remediation