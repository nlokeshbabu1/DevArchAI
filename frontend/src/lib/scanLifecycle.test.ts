import { describe, expect, it } from 'vitest'

import { getScanCompletionPresentation } from './scanLifecycle'

describe('scan completion presentation', () => {
  it.each([
    ['pending', 'enriching'],
    ['queued', 'enriching'],
    ['processing', 'enriching'],
    ['completed', 'complete'],
    ['failed', 'partial'],
  ])('maps AI status %s to %s', (aiStatus, expected) => {
    expect(getScanCompletionPresentation('completed', aiStatus)).toBe(expected)
  })

  it('preserves a failed static scan as partial', () => {
    expect(getScanCompletionPresentation('failed', 'processing')).toBe('partial')
  })
})
