import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FindingsExplorer } from './FindingsExplorer'

const finding = {
  id: 'finding-1',
  rule_id: 'K8S-001',
  rule_name: 'Missing security context',
  severity: 'high' as const,
  category: 'security',
  description: 'Container has no security context',
  recommendation: 'Add a security context',
  file_path: 'deployment.yaml',
  line_number: 12,
}

function renderExplorer(onFindingClick = vi.fn()) {
  return render(
    <FindingsExplorer
      findings={[finding]}
      severityFilter="all"
      sortBy="severity"
      searchQuery=""
      expandedFinding={null}
      onSeverityFilterChange={vi.fn()}
      onSortByChange={vi.fn()}
      onSearchQueryChange={vi.fn()}
      onExpandedFindingChange={vi.fn()}
      onFindingClick={onFindingClick}
    />,
  )
}

describe('FindingsExplorer row selection', () => {
  it('opens the selected finding from row click and keyboard activation', () => {
    const onFindingClick = vi.fn()
    renderExplorer(onFindingClick)
    const row = screen.getByRole('button', { name: 'Open finding K8S-001' })
    fireEvent.click(row)
    fireEvent.keyDown(row, { key: 'Enter' })
    expect(onFindingClick).toHaveBeenCalledWith('finding-1')
    expect(onFindingClick).toHaveBeenCalledTimes(2)
  })

  it('does not select a finding when expanding the nested control', () => {
    const onFindingClick = vi.fn()
    const onExpandedFindingChange = vi.fn()
    render(
      <FindingsExplorer
        {...{
          findings: [finding], severityFilter: 'all', sortBy: 'severity', searchQuery: '', expandedFinding: null,
          onSeverityFilterChange: vi.fn(), onSortByChange: vi.fn(), onSearchQueryChange: vi.fn(),
          onExpandedFindingChange, onFindingClick,
        }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Expand finding' }))
    expect(onExpandedFindingChange).toHaveBeenCalledWith('finding-1')
    expect(onFindingClick).not.toHaveBeenCalled()
  })
})
