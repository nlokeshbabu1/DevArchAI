import { describe, expect, it } from 'vitest'

import { formatRuleIdentifier, resolveRuleDocumentationUrl } from './rule-documentation'

describe('rule documentation helpers', () => {
  it('deduplicates repeated rule ids', () => {
    expect(formatRuleIdentifier('K8S-SEC-001 K8S-SEC-001')).toBe('K8S-SEC-001')
  })

  it('returns exact k8s rule doc when known', () => {
    const url = resolveRuleDocumentationUrl({ rule_id: 'K8S-SEC-001' })
    expect(url).toContain('kubernetes.io/docs')
  })
})