import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RiskTable } from './RiskTable'

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => navigate }
})

describe('RiskTable navigation', () => {
  it('opens the repository results handoff instead of the repository list query route', () => {
    render(
      <MemoryRouter>
        <RiskTable
          repositories={[{
            id: 'repo-1',
            name: 'api-service',
            url: 'https://github.com/acme/api-service',
            default_branch: 'main',
            scan_count: 1,
            last_scan_at: '2026-11-22T00:00:00Z',
            issues: { critical: 1, high: 0, medium: 0, low: 0, info: 0 },
          } as never]}
          getScore={() => 72}
          getCritical={() => 1}
          getHigh={() => 0}
          formatDate={() => 'Today'}
        />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getAllByText('api-service')[0])
    expect(navigate).toHaveBeenCalledWith('/repositories/repo-1/results')
    expect(navigate).not.toHaveBeenCalledWith('/repositories?id=repo-1')
  })
})
