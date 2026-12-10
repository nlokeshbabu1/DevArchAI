import { renderHook, act } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

import { useElapsedTime } from './useElapsedTime'

describe('useElapsedTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2024-01-01T00:02:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('does not reset elapsed when startedAt string is stable across rerenders', () => {
    const startedAt = '2024-01-01T00:00:00Z'
    const { result, rerender } = renderHook(
      ({ terminal }) => useElapsedTime(startedAt, terminal),
      { initialProps: { terminal: false } },
    )

    expect(result.current).toBe(120)
    act(() => { vi.advanceTimersByTime(5000) })
    expect(result.current).toBe(125)

    rerender({ terminal: false })
    act(() => { vi.advanceTimersByTime(1000) })
    expect(result.current).toBe(126)
  })
})