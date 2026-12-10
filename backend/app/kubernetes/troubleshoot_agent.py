"""Live-data Kubernetes troubleshooting agent (no security-finding pipeline)."""

from __future__ import annotations

import re
import uuid
from datetime import UTC, datetime
from typing import Any


_UNHEALTHY_WAITING = frozenset({
    "CrashLoopBackOff",
    "ImagePullBackOff",
    "ErrImagePull",
    "CreateContainerConfigError",
    "CreateContainerError",
})

_POD_PHASES = frozenset({"Running", "Pending", "Failed", "Succeeded", "Unknown"})


def _normalize_phase(status: str | None) -> str:
    if not status:
        return "Unknown"
    s = status.strip()
    if s in _POD_PHASES:
        return s
    return "Unknown"


def _pod_ready_summary(pod: dict[str, Any]) -> str:
    containers = pod.get("containers") or []
    if not containers:
        return "unknown"
    ready = sum(1 for c in containers if c.get("ready"))
    return f"{ready}/{len(containers)}"


def _extract_namespace(question: str) -> str | None:
    q = question.lower()
    if "default namespace" in q or "namespace default" in q or " in default" in q:
        return "default"
    m = re.search(r"(?:in|from)\s+['\"]?([a-z0-9](?:[-a-z0-9]*[a-z0-9])?)['\"]?\s+namespace", q)
    if m:
        return m.group(1)
    m = re.search(r"namespace\s+['\"]?([a-z0-9](?:[-a-z0-9]*[a-z0-9])?)['\"]?", q)
    if m:
        return m.group(1)
    return None


def _extract_pod_name(question: str, pods: list[dict[str, Any]]) -> tuple[dict[str, Any] | None, str | None]:
    q = question.lower()
    for pod in pods:
        name = str(pod.get("name", ""))
        if name and name.lower() in q:
            return pod, str(pod.get("namespace") or "")
    m = re.search(
        r"([a-z0-9](?:[-a-z0-9]*[a-z0-9])?(?:-[a-z0-9]{5,12})?-[a-z0-9]{4,})",
        question,
        re.I,
    )
    if m:
        token = m.group(1).lower()
        for pod in pods:
            if str(pod.get("name", "")).lower() == token or token in str(pod.get("name", "")).lower():
                return pod, str(pod.get("namespace") or "")
    return None, None


def classify_intent(question: str) -> str:
    q = question.lower()
    if "pod" in q and any(k in q for k in ("which pods", "pods are failing", "unhealthy", "crashloop")):
        return "pod_unhealthy"
    if re.search(r"[a-z0-9](?:-[a-z0-9]+){2,}-[a-z0-9]{4,}", q, re.I):
        if any(k in q for k in ("why", "failing", "fail", "restart", "crash", "error", "broken")):
            return "pod_diagnosis"
    if any(k in q for k in ("restarting", "why is", "why are", "root cause")) or (
        "failing" in q and ("pod" in q or "pods" in q)
    ):
        return "pod_diagnosis"
    if "crashloop" in q or "imagepull" in q or "failing" in q and "pod" in q:
        return "pod_unhealthy"
    if "pod" in q and ("all namespace" in q or "every namespace" in q or "across" in q):
        return "pod_list_all"
    if "pod" in q and any(k in q for k in ("how many", "count", "running", "number of")):
        return "pod_count_namespace"
    if "service" in q and "endpoint" in q:
        return "service_no_endpoints"
    if "service" in q and any(k in q for k in ("how many", "count", "number of")):
        return "service_count_namespace"
    if "namespace" in q and "summary" in q:
        return "namespace_summary"
    if "deployment" in q and any(k in q for k in ("unavailable", "replica", "not ready")):
        return "deployment_unavailable"
    if "event" in q and ("warning" in q or "recent" in q):
        return "events_warning"
    if "pod" in q:
        return "pod_count_namespace"
    return "cluster_overview"


def _count_pods(pods: list[dict[str, Any]], *, namespace: str | None = None) -> dict[str, Any]:
    filtered = [p for p in pods if not namespace or p.get("namespace") == namespace]
    phase_counts = {"Running": 0, "Pending": 0, "Failed": 0, "Unknown": 0, "Succeeded": 0}
    not_ready: list[dict[str, Any]] = []
    crash_loop: list[dict[str, Any]] = []
    image_pull: list[dict[str, Any]] = []

    for pod in filtered:
        phase = _normalize_phase(str(pod.get("status")))
        if phase in phase_counts:
            phase_counts[phase] += 1
        else:
            phase_counts["Unknown"] += 1

        reason = str(pod.get("status_reason") or "")
        if reason in _UNHEALTHY_WAITING or reason == "CrashLoopBackOff":
            if "imagepull" in reason.lower():
                image_pull.append(pod)
            else:
                crash_loop.append(pod)

        ready = _pod_ready_summary(pod)
        parts = ready.split("/")
        if len(parts) == 2 and int(parts[0] or 0) < int(parts[1] or 0):
            not_ready.append(pod)

    return {
        "total": len(filtered),
        "phase": phase_counts,
        "not_ready_pods": not_ready,
        "crash_loop_pods": crash_loop,
        "image_pull_pods": image_pull,
        "pods": filtered,
    }


def _investigate_pod_count(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    ns = _extract_namespace(question) or "default"
    stats = _count_pods(snapshot.get("pods", []), namespace=ns)
    phase = stats["phase"]
    answer = (
        f"In namespace **{ns}**, there are **{stats['total']}** pod(s): "
        f"**{phase['Running']}** Running, **{phase['Pending']}** Pending, "
        f"**{phase['Failed']}** Failed, **{phase['Unknown']}** Unknown "
        f"(Succeeded: {phase['Succeeded']})."
    )
    if stats["not_ready_pods"]:
        answer += f" **{len(stats['not_ready_pods'])}** pod(s) have containers not ready."
    rows = [
        {
            "namespace": p.get("namespace"),
            "name": p.get("name"),
            "phase": p.get("status"),
            "readiness": _pod_ready_summary(p),
            "restarts": p.get("restart_count"),
            "node": p.get("node"),
            "waiting_reason": p.get("status_reason"),
        }
        for p in stats["pods"][:50]
    ]
    return {
        "intent": "pod_count_namespace",
        "namespace": ns,
        "answer": answer,
        "resource_summary": {"pods": phase, "total": stats["total"]},
        "affected_resources": rows,
        "evidence": [],
    }


def _investigate_pod_list_all(snapshot: dict[str, Any]) -> dict[str, Any]:
    pods = snapshot.get("pods", [])
    by_ns: dict[str, int] = {}
    for p in pods:
        ns = str(p.get("namespace") or "default")
        by_ns[ns] = by_ns.get(ns, 0) + 1
    stats = _count_pods(pods, namespace=None)
    answer = (
        f"The cluster has **{stats['total']}** pod(s) across **{len(by_ns)}** namespace(s). "
        f"Running: **{stats['phase']['Running']}**, Pending: **{stats['phase']['Pending']}**, "
        f"Failed: **{stats['phase']['Failed']}**."
    )
    rows = [
        {
            "namespace": p.get("namespace"),
            "name": p.get("name"),
            "phase": p.get("status"),
            "readiness": _pod_ready_summary(p),
            "restarts": p.get("restart_count"),
            "node": p.get("node"),
        }
        for p in pods[:100]
    ]
    return {
        "intent": "pod_list_all",
        "answer": answer,
        "resource_summary": {"pods_by_namespace": by_ns, **stats["phase"]},
        "affected_resources": rows,
        "evidence": [],
    }


def _investigate_unhealthy_pods(snapshot: dict[str, Any]) -> dict[str, Any]:
    pods = snapshot.get("pods", [])
    unhealthy: list[dict[str, Any]] = []
    for p in pods:
        phase = _normalize_phase(str(p.get("status")))
        reason = str(p.get("status_reason") or "")
        ready = _pod_ready_summary(p)
        if phase in ("Failed", "Pending") or reason in _UNHEALTHY_WAITING:
            unhealthy.append(p)
        elif ready != "unknown":
            num, den = ready.split("/")
            if int(num) < int(den):
                unhealthy.append(p)

    rows = [
        {
            "namespace": p.get("namespace"),
            "name": p.get("name"),
            "phase": p.get("status"),
            "container_reason": p.get("status_reason"),
            "readiness": _pod_ready_summary(p),
            "restarts": p.get("restart_count"),
        }
        for p in unhealthy[:50]
    ]
    answer = (
        f"Found **{len(unhealthy)}** unhealthy or non-ready pod(s). "
        "CrashLoopBackOff and ImagePullBackOff are container waiting reasons, not Pod phases."
    )
    return {
        "intent": "pod_unhealthy",
        "answer": answer,
        "affected_resources": rows,
        "resource_summary": {"unhealthy_total": len(unhealthy)},
        "evidence": [],
    }


def _investigate_service_count(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    ns = _extract_namespace(question) or "default"
    services = [s for s in snapshot.get("services", []) if s.get("namespace") == ns]
    rows = [
        {
            "name": s.get("name"),
            "type": s.get("type"),
            "cluster_ip": s.get("cluster_ip"),
            "ports": s.get("ports"),
            "ready_endpoints": s.get("ready_endpoints"),
        }
        for s in services[:50]
    ]
    answer = (
        f"Namespace **{ns}** has **{len(services)}** Service object(s). "
        "Services do not have a Running/Failed phase like Pods; check EndpointSlices or backend pods for health."
    )
    return {
        "intent": "service_count_namespace",
        "namespace": ns,
        "answer": answer,
        "affected_resources": rows,
        "resource_summary": {"services_total": len(services)},
        "evidence": [],
    }


def _investigate_service_no_endpoints(snapshot: dict[str, Any]) -> dict[str, Any]:
    bad = [
        s for s in snapshot.get("services", [])
        if (s.get("ready_endpoints") or 0) == 0 and s.get("type") not in ("ExternalName",)
    ]
    rows = [
        {
            "namespace": s.get("namespace"),
            "name": s.get("name"),
            "type": s.get("type"),
            "selector": s.get("selector"),
            "ready_endpoints": s.get("ready_endpoints", 0),
        }
        for s in bad[:50]
    ]
    answer = f"**{len(bad)}** service(s) have no ready endpoints."
    return {
        "intent": "service_no_endpoints",
        "answer": answer,
        "affected_resources": rows,
        "evidence": [],
    }


def _investigate_namespace_summary(snapshot: dict[str, Any]) -> dict[str, Any]:
    namespaces = snapshot.get("namespaces", [])
    pods = snapshot.get("pods", [])
    summary: list[dict[str, Any]] = []
    for ns in namespaces:
        name = ns.get("name")
        ns_pods = [p for p in pods if p.get("namespace") == name]
        stats = _count_pods(ns_pods)
        unhealthy = len(stats["crash_loop_pods"]) + len(stats["image_pull_pods"]) + stats["phase"]["Failed"]
        summary.append({
            "namespace": name,
            "status": ns.get("status"),
            "pod_total": stats["total"],
            "running": stats["phase"]["Running"],
            "unhealthy_signals": unhealthy,
        })
    answer = f"Summarized **{len(summary)}** namespace(s) with live pod counts."
    return {
        "intent": "namespace_summary",
        "answer": answer,
        "affected_resources": summary,
        "evidence": [],
    }


def _investigate_deployments(snapshot: dict[str, Any]) -> dict[str, Any]:
    deps = snapshot.get("deployments", [])
    bad = [
        d for d in deps
        if (d.get("unavailable_replicas") or 0) > 0
        or (d.get("ready_replicas") or 0) < (d.get("desired_replicas") or 0)
    ]
    rows = [
        {
            "namespace": d.get("namespace"),
            "name": d.get("name"),
            "desired": d.get("desired_replicas"),
            "ready": d.get("ready_replicas"),
            "available": d.get("available_replicas"),
            "unavailable": d.get("unavailable_replicas"),
        }
        for d in bad[:50]
    ]
    answer = f"**{len(bad)}** deployment(s) have unavailable or not-ready replicas."
    return {
        "intent": "deployment_unavailable",
        "answer": answer,
        "affected_resources": rows,
        "evidence": [],
    }


def _investigate_events(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    ns = _extract_namespace(question)
    events = snapshot.get("events", [])
    warnings = [
        e for e in events
        if str(e.get("severity", "")).lower() == "warning"
        or str(e.get("type", "")).lower() == "warning"
    ]
    if ns:
        warnings = [e for e in warnings if e.get("namespace") == ns]
    warnings = sorted(warnings, key=lambda x: x.get("timestamp") or "", reverse=True)[:30]
    scope = ns or "all namespaces"
    answer = f"Showing **{len(warnings)}** recent warning event(s) in **{scope}**."
    return {
        "intent": "events_warning",
        "namespace": ns,
        "answer": answer,
        "affected_resources": [],
        "evidence": warnings,
    }


def _investigate_pod_diagnosis(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    pods = snapshot.get("pods", [])
    target, ns = _extract_pod_name(question, pods)
    events = snapshot.get("events", [])

    if not target:
        return {
            "intent": "pod_diagnosis",
            "answer": "Could not match a pod name in your question. Re-run with the exact pod name and namespace.",
            "root_cause": {
                "status": "insufficient_evidence",
                "summary": "Pod not resolved from question text.",
            },
            "evidence": [],
            "affected_resources": [],
            "recommended_remediation": None,
            "approval_required": False,
        }

    pod_name = str(target.get("name"))
    namespace = ns or str(target.get("namespace") or "")
    related = [
        e for e in events
        if pod_name in str(e.get("resource", ""))
    ][:15]

    reason = str(target.get("status_reason") or target.get("status") or "Unknown")
    restarts = target.get("restart_count") or 0
    answer_lines = [
        f"Pod **{namespace}/{pod_name}** phase **{target.get('status')}**, signal **{reason}**, "
        f"restarts **{restarts}**, readiness **{_pod_ready_summary(target)}**.",
    ]
    for c in target.get("containers") or []:
        if c.get("waiting_message"):
            answer_lines.append(
                f"Container **{c.get('name')}**: {c.get('waiting_reason')} — {c.get('waiting_message')[:300]}"
            )
        if c.get("last_terminated_reason"):
            answer_lines.append(
                f"Container **{c.get('name')}** last exit: {c.get('last_terminated_reason')} "
                f"(code {c.get('last_terminated_exit_code')})"
            )
    if related:
        answer_lines.append("Cached warning events for this pod:")
        for e in related[:5]:
            answer_lines.append(f"- **{e.get('reason')}**: {(e.get('message') or '')[:350]}")
    else:
        answer_lines.append(
            "No warning events for this pod in the cached snapshot — live event/log fetch will run next."
        )

    root_summary = "\n\n".join(answer_lines)
    suspected = reason in _UNHEALTHY_WAITING or str(target.get("status")) in ("Failed", "Pending")

    return {
        "intent": "pod_diagnosis",
        "namespace": namespace,
        "pod_name": pod_name,
        "answer": root_summary,
        "investigation_summary": {
            "cluster": snapshot.get("cluster_name"),
            "namespace": namespace,
            "resource": f"Pod/{pod_name}",
            "phase": target.get("status"),
            "readiness": _pod_ready_summary(target),
            "restart_count": restarts,
            "investigated_at": datetime.now(UTC).isoformat(),
        },
        "root_cause": {
            "status": "confirmed" if suspected and reason != "Unknown" else "suspected",
            "summary": root_summary,
        },
        "evidence": {
            "events": related,
            "containers": target.get("containers") or [],
        },
        "affected_resources": [
            {
                "namespace": namespace,
                "name": pod_name,
                "phase": target.get("status"),
                "signal": reason,
                "readiness": _pod_ready_summary(target),
                "restarts": restarts,
                "node": target.get("node"),
            }
        ],
        "recommended_remediation": None,
        "needs_live_enrichment": True,
        "approval_required": False,
        "verification": [
            "Pod phase becomes Running",
            "All containers ready",
            "Restart count stops increasing",
        ],
    }


def _investigate_overview(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    ov = snapshot.get("overview") or {}
    pods = ov.get("pods") or {}
    answer = (
        f"Cluster **{snapshot.get('cluster_name')}** overview (collected {snapshot.get('collected_at')}): "
        f"{pods.get('total', 0)} pods, {pods.get('running', 0)} running, "
        f"{pods.get('pending', 0)} pending, {pods.get('failed', 0)} failed."
    )
    return {
        "intent": "cluster_overview",
        "answer": answer,
        "resource_summary": ov,
        "evidence": [],
    }


def run_troubleshoot_investigation(snapshot: dict[str, Any], question: str) -> dict[str, Any]:
    """Produce a structured troubleshooting response from a fresh cluster snapshot."""
    intent = classify_intent(question)
    handlers = {
        "pod_count_namespace": lambda: _investigate_pod_count(snapshot, question),
        "pod_list_all": lambda: _investigate_pod_list_all(snapshot),
        "pod_unhealthy": lambda: _investigate_unhealthy_pods(snapshot),
        "service_count_namespace": lambda: _investigate_service_count(snapshot, question),
        "service_no_endpoints": lambda: _investigate_service_no_endpoints(snapshot),
        "namespace_summary": lambda: _investigate_namespace_summary(snapshot),
        "deployment_unavailable": lambda: _investigate_deployments(snapshot),
        "events_warning": lambda: _investigate_events(snapshot, question),
        "pod_diagnosis": lambda: _investigate_pod_diagnosis(snapshot, question),
        "cluster_overview": lambda: _investigate_overview(snapshot, question),
    }
    body = handlers.get(intent, lambda: _investigate_overview(snapshot, question))()

    investigation_id = str(uuid.uuid4())
    collected_at = snapshot.get("collected_at")
    result = {
        "analysis_type": "troubleshoot",
        "investigation_id": investigation_id,
        "question": question,
        "intent": body.get("intent", intent),
        "answer": body.get("answer"),
        "data_source": "live_snapshot",
        "data_freshness": collected_at,
        "cluster_name": snapshot.get("cluster_name"),
        "namespace": body.get("namespace"),
        "pod_name": body.get("pod_name"),
        "resource_summary": body.get("resource_summary"),
        "affected_resources": body.get("affected_resources", []),
        "evidence": body.get("evidence", []),
        "investigation_summary": body.get("investigation_summary"),
        "root_cause": body.get("root_cause"),
        "recommended_remediation": body.get("recommended_remediation"),
        "approval_required": body.get("approval_required", False),
        "verification": body.get("verification"),
        "tool_errors": [],
        "generated_at": datetime.now(UTC).isoformat(),
        # Backward-compatible aliases (avoid copilot-shaped fields)
        "finding_count": 0,
        "recommendation_count": 0,
    }
    if body.get("root_cause") and isinstance(body["root_cause"], dict):
        result["confidence"] = {
            "level": body["root_cause"].get("status", "suspected"),
            "evidence_items": len(body.get("evidence", []) if isinstance(body.get("evidence"), list) else []),
        }
    return result