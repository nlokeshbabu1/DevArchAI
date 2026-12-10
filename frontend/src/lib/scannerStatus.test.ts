import { describe, expect, it } from 'vitest'

import { isScannerFinished, normalizeScannerWsStatus } from './scannerStatus'

describe('normalizeScannerWsStatus', () => {
  it('normalizes backend enum values', () => {
    expect(normalizeScannerWsStatus('COMPLETED_NO_FINDINGS')).toBe('completed_no_findings')
    expect(normalizeScannerWsStatus('COMPLETED_WITH_FINDINGS')).toBe('completed_with_findings')
    expect(normalizeScannerWsStatus('SKIPPED_NOT_APPLICABLE')).toBe('skipped')
  })

  it('marks finished scanners', () => {
    expect(isScannerFinished(normalizeScannerWsStatus('COMPLETED_WITH_FINDINGS'))).toBe(true)
    expect(isScannerFinished(normalizeScannerWsStatus('FAILED'))).toBe(true)
    expect(isScannerFinished(normalizeScannerWsStatus('RUNNING'))).toBe(false)
  })
})