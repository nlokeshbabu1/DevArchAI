import { useReducedMotion } from 'framer-motion'
import { memo, useEffect, useRef, useState } from 'react'

import { NetworkParticleCanvas } from '../landing/NetworkParticleCanvas'

interface AuthPageBackgroundProps {
  variant: 'login' | 'register'
}

export const AuthPageBackground = memo(function AuthPageBackground({
  variant,
}: AuthPageBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (import.meta.env.MODE === 'test') {
      return
    }
    const node = containerRef.current
    if (!node) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.01 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const accentClass = variant === 'login' ? 'auth-ambient-accent-login' : 'auth-ambient-accent-register'

  return (
    <div
      ref={containerRef}
      className="auth-ambient-background pointer-events-none fixed inset-0"
      style={{ zIndex: 0 }}
      aria-hidden
      data-testid="auth-page-background"
    >
      <div className="absolute inset-0 auth-ambient-base" />
      <div className={`absolute inset-0 auth-ambient-field ${accentClass}`} />

      {!prefersReducedMotion && (
        <>
          <div
            className={`absolute inset-0 auth-ambient-orbs auth-ambient-orbs--${variant} auth-ambient-orbs-animate`}
          />
          <div className="absolute inset-0 auth-ambient-beam-left auth-ambient-drift-slow" />
          <div className="absolute inset-0 auth-ambient-beam-right hidden md:block auth-ambient-drift-slow-b" />
        </>
      )}

      {!prefersReducedMotion && isVisible && (
        <NetworkParticleCanvas
          variant="auth"
          className="auth-particle-canvas opacity-60 sm:opacity-[0.78]"
        />
      )}

      <div className="absolute inset-0 auth-ambient-vignette" />
    </div>
  )
})