"""Unit tests for Kubernetes troubleshoot agent."""

from app.kubernetes.finding_utils import deduplicate_security_findings, unique_severity_counts
from app.kubernetes.troubleshoot_agent import classify_intent, run_troubleshoot_investigation

SAMPLE_SNAPSHOT = {
    "cluster_name": "test-cluster",
    "collected_at": "2026-01-01T00:00:00Z",
    "overview": {"pods": {"total": 3, "running": 2, "pending": 1, "failed": 0}},
    "pods": [
        {
            "namespace": "default",
            "name": "app-a",
            "status": "Running",
            "status_reason": None,
            "restart_count": 0,
            "containers": [{"name": "c1", "ready": True}],
        },
        {
            "namespace": "default",
            "name": "app-b",
            "status": "Running",
            "status_reason": None,
            "restart_count": 1,
            "containers": [{"name": "c1", "ready": False}],
        },
        {
            "namespace": "default",
            "name": "bad",
            "status": "Running",
            "status_reason": "CrashLoopBackOff",
            "restart_count": 5,
            "containers": [{"name": "c1", "ready": False}],
        },
        {
            "namespace": "kube-system",
            "name": "dns",
            "status": "Running",
            "status_reason": None,
            "restart_count": 0,
            "containers": [{"name": "c1", "ready": True}],
        },
    ],
    "services": [
        {
            "namespace": "default",
            "name": "api",
            "type": "ClusterIP",
            "ready_endpoints": 2,
            "selector": {"app": "app-a"},
        },
        {
            "namespace": "default",
            "name": "orphan",
            "type": "ClusterIP",
            "ready_endpoints": 0,
            "selector": {"app": "missing"},
        },
    ],
    "deployments": [
        {
            "namespace": "default",
            "name": "app",
            "desired_replicas": 2,
            "ready_replicas": 1,
            "available_replicas": 1,
            "unavailable_replicas": 1,
        }
    ],
    "namespaces": [{"name": "default", "status": "Active"}, {"name": "kube-system", "status": "Active"}],
    "events": [
        {
            "namespace": "default",
            "resource": "Pod/bad",
            "reason": "BackOff",
            "message": "back-off restarting",
            "severity": "Warning",
            "timestamp": "2026-01-01T01:00:00Z",
        }
    ],
}


def test_classify_pod_count_intent():
    assert classify_intent("How many pods are running in the default namespace?") == "pod_count_namespace"


def test_classify_pod_diagnosis_from_messy_question():
    q = "why one pods this frontend-devarchai-5959d89b77-vdpjb in failing in default name space"
    assert classify_intent(q) == "pod_diagnosis"


def test_pod_count_in_default_namespace():
    result = run_troubleshoot_investigation(
        SAMPLE_SNAPSHOT,
        "How many pods are running in the default namespace?",
    )
    assert result["analysis_type"] == "troubleshoot"
    assert result["finding_count"] == 0
    assert "3" in result["answer"]
    assert result["data_source"] == "live_snapshot"
    assert result["resource_summary"]["total"] == 3


def test_crashloop_is_not_pod_phase():
    result = run_troubleshoot_investigation(SAMPLE_SNAPSHOT, "Which pods are failing in the cluster?")
    names = {r["name"] for r in result["affected_resources"]}
    assert "bad" in names
    assert "CrashLoopBackOff" in result["answer"]


def test_service_no_endpoints():
    result = run_troubleshoot_investigation(SAMPLE_SNAPSHOT, "Show services with no healthy endpoints")
    assert result["intent"] == "service_no_endpoints"
    assert any(r["name"] == "orphan" for r in result["affected_resources"])


def test_deduplicate_security_findings():
    findings = [
        {"rule_id": "K8S-SEC-RBAC-WILDCARD", "namespace": "", "resource": "ClusterRole/x", "evidence": {"verbs": ["*"]}},
        {"rule_id": "K8S-SEC-RBAC-WILDCARD", "namespace": "", "resource": "ClusterRole/x", "evidence": {"verbs": ["*"]}},
        {"rule_id": "K8S-SEC-RBAC-WILDCARD", "namespace": "", "resource": "ClusterRole/y", "evidence": {"verbs": ["*"]}},
    ]
    deduped = deduplicate_security_findings(findings)
    assert len(deduped) == 2
    for item in deduped:
        item["severity"] = "high"
    counts = unique_severity_counts(
        [
            *deduped,
            {"severity": "high", "rule_id": "a", "resource": "r1", "evidence": {}},
        ]
    )
    assert counts["high"] == 3


def test_troubleshoot_does_not_return_security_shape():
    result = run_troubleshoot_investigation(
        SAMPLE_SNAPSHOT,
        "check how can pods are running in the default namespace",
    )
    assert "findings_by_severity" not in result
    assert result.get("recommendations") is None