export type NormalizedScannerStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'completed_with_findings'
  | 'completed_no_findings'
  | 'skipped'
  | 'unavailable'
  | 'failed'

export function normalizeScannerWsStatus(raw: string | undefined | null): NormalizedScannerStatus {
  const value = String(raw || '').toLowerCase()
  if (!value || value === 'pending' || value === 'discovered' || value === 'initializing') {
    return 'pending'
  }
  if (value === 'running') {return 'running'}
  if (value === 'completed_with_findings') {return 'completed_with_findings'}
  if (value === 'completed_no_findings' || value === 'completed') {return 'completed_no_findings'}
  if (value.startsWith('skipped')) {return 'skipped'}
  if (value === 'unavailable' || value === 'disabled') {return 'unavailable'}
  if (value === 'failed') {return 'failed'}
  return 'pending'
}

export function isScannerFinished(status: NormalizedScannerStatus): boolean {
  return (
    status === 'completed_with_findings'
    || status === 'completed_no_findings'
    || status === 'skipped'
    || status === 'unavailable'
    || status === 'failed'
  )
}