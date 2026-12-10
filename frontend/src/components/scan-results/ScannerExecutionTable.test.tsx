import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ScannerFailureWarning } from './ScannerExecutionTable'

describe('ScannerFailureWarning', () => {
  it('shows actual failed scanners and preserves completed status context', () => {
    render(
      <ScannerFailureWarning executions={[
        {
          scanner_id: 'hadolint', scanner_name: 'Hadolint', status: 'FAILED', findings_count: 0,
          error_message: 'token=secret-value\ninternal stack trace',
        },
        {
          scanner_id: 'kube_score', scanner_name: 'kube-score', status: 'COMPLETED', findings_count: 2,
          error_message: null,
        },
      ]} />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Hadolint — Failed')
    expect(screen.getByRole('alert')).toHaveTextContent('kube-score — Completed')
    expect(screen.getByRole('alert')).not.toHaveTextContent('secret-value')
  })

  it('does not render when all scanners succeed', () => {
    const { container } = render(
      <ScannerFailureWarning executions={[{
        scanner_id: 'hadolint', scanner_name: 'Hadolint', status: 'COMPLETED_NO_FINDINGS', findings_count: 0,
        error_message: null,
      }]} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
