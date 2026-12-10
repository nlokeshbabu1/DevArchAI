import { useEffect, useRef, useState } from 'react'

/**
 * Elapsed seconds from a persisted scan start timestamp.
 * Anchors start time on first valid `startedAt` and does not reset on polling refresh.
 */
export function useElapsedTime(
  startedAt: string | null | undefined,
  isTerminal: boolean,
  completedAt?: string | null,
): number {
  const startMsRef = useRef<number | null>(null)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!startedAt) {return}
    const parsed = new Date(startedAt).getTime()
    if (Number.isNaN(parsed)) {return}
  }, [startedAt])

  useEffect(() => {
    if (startedAt && startMsRef.current === null) {
      const parsed = new Date(startedAt).getTime()
      if (!Number.isNaN(parsed)) {
        startMsRef.current = parsed
      }
    }
  }, [startedAt])

  useEffect(() => {
    const start = startMsRef.current
    if (!start) {return}

    const compute = () => {
      const endMs = isTerminal
        ? (completedAt ? new Date(completedAt).getTime() : Date.now())
        : Date.now()
      const end = Number.isNaN(endMs) ? Date.now() : endMs
      return Math.max(0, Math.floor((end - start) / 1000))
    }

    setElapsed(compute())
    if (isTerminal) {return}

    const interval = setInterval(() => {
      setElapsed(compute())
    }, 1000)
    return () => clearInterval(interval)
  }, [isTerminal, completedAt])

  return elapsed
}