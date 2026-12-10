/**
 * Format rule identifiers and resolve documentation URLs for finding drawers.
 * Backend remains authoritative when `documentation_url` is present on findings.
 */

const K8S_RULE_DOCS: Record<string, string> = {
  'K8S-SEC-001': 'https://kubernetes.io/docs/concepts/security/pod-security-standards/',
  'K8S-SEC-002': 'https://kubernetes.io/docs/tasks/configure-pod-container/security-context/',
  'K8S-SEC-003': 'https://kubernetes.io/docs/concepts/security/pod-security-standards/',
  'K8S-SEC-004': 'https://kubernetes.io/docs/concepts/services-networking/network-policies/',
  'K8S-SEC-005': 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/',
  'K8S-SEC-006': 'https://kubernetes.io/docs/concepts/configuration/secret/',
  'K8S-SEC-007': 'https://kubernetes.io/docs/tasks/configure-pod-container/security-context/',
  'K8S-SEC-008': 'https://kubernetes.io/docs/concepts/security/pod-security-standards/',
  'K8S-SEC-009': 'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/',
  'K8S-SEC-010': 'https://kubernetes.io/docs/concepts/services-networking/network-policies/',
}

export function formatRuleIdentifier(ruleId?: string | null): string {
  if (!ruleId) {
    return 'Unknown rule'
  }
  const trimmed = ruleId.trim()
  const duplicate = trimmed.match(/^(K8S-[A-Z]+-\d{3})\s+\1/i)
  if (duplicate) {
    return duplicate[1].toUpperCase()
  }
  const composite = trimmed.match(/^(K8S-[A-Z]+-\d{3})\s+([A-Z0-9-]+)$/i)
  if (composite && composite[2].toUpperCase() !== composite[1].toUpperCase()) {
    return `${composite[1].toUpperCase()} · ${composite[2].toUpperCase()}`
  }
  return trimmed.replace(/\s+/g, ' ')
}

export function resolveRuleDocumentationUrl(finding: {
  documentation_url?: string | null
  rule_id?: string | null
  category?: string | null
}): string | null {
  if (finding.documentation_url) {
    return finding.documentation_url
  }
  const ruleId = (finding.rule_id || '').toUpperCase()
  if (ruleId in K8S_RULE_DOCS) {
    return K8S_RULE_DOCS[ruleId]
  }
  if (ruleId.startsWith('K8S-')) {
    return 'https://kubernetes.io/docs/'
  }
  const category = (finding.category || '').toLowerCase()
  if (category.includes('kubernetes') || ruleId.startsWith('K8S')) {
    return 'https://kubernetes.io/docs/'
  }
  if (category.includes('docker') || ruleId.startsWith('DKR')) {
    return 'https://docs.docker.com/'
  }
  if (category.includes('terraform') || ruleId.startsWith('TF')) {
    return 'https://developer.hashicorp.com/terraform/docs'
  }
  return null
}