import { useReducedMotion } from 'framer-motion'
import { memo, useEffect, useRef, useState } from 'react'

import { NetworkParticleCanvas } from './NetworkParticleCanvas'

export const LandingPageBackground = memo(function LandingPageBackground() {
  const containerRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (import.meta.env.MODE === 'test') {
      setIsVisible(true)
      return
    }
    const node = containerRef.current
    if (!node) {
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { root: null, threshold: 0.01 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none"
      style={{ zIndex: 0 }}
      aria-hidden="true"
      data-testid="landing-page-background"
    >
      {/* Layer 1 — midnight navy base */}
      <div className="absolute inset-0 landing-bg-base" aria-hidden />

      {/* Layer 2 — cinematic ambient lighting (CSS) */}
      <div
        className={`absolute inset-0 landing-ambient-field ${prefersReducedMotion ? 'landing-ambient-static' : ''}`}
        aria-hidden
      />
      <div
        className={`absolute inset-0 hidden sm:block landing-ambient-beam-left ${prefersReducedMotion ? 'landing-ambient-static' : 'landing-ambient-drift-a'}`}
        aria-hidden
      />
      <div
        className={`absolute inset-0 hidden sm:block landing-ambient-beam-right ${prefersReducedMotion ? 'landing-ambient-static' : 'landing-ambient-drift-b'}`}
        aria-hidden
      />
      <div
        className={`absolute inset-0 landing-ambient-hero-glow ${prefersReducedMotion ? 'landing-ambient-static' : 'landing-ambient-drift-c'}`}
        aria-hidden
      />

      {!prefersReducedMotion && (
        <div
          className={`absolute inset-0 overflow-hidden hidden md:block ${isVisible ? '' : '[&_.aurora-blob]:![animation-play-state:paused]'}`}
        >
          <div
            className="aurora-blob animate-aurora-a"
            style={{
              width: '62vw',
              height: '62vw',
              left: '-12%',
              top: '-15%',
              background: 'radial-gradient(circle at 35% 35%, rgba(34, 211, 238, 0.22), transparent 68%)',
            }}
          />
          <div
            className="aurora-blob animate-aurora-b"
            style={{
              width: '54vw',
              height: '54vw',
              right: '-12%',
              top: '18%',
              background: 'radial-gradient(circle at 60% 40%, rgba(59, 130, 246, 0.2), transparent 68%)',
            }}
          />
          <div
            className="aurora-blob animate-aurora-c"
            style={{
              width: '46vw',
              height: '46vw',
              left: '22%',
              bottom: '-20%',
              background: 'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.15), transparent 70%)',
            }}
          />
        </div>
      )}

      {/* Layer 3 — particle network */}
      <NetworkParticleCanvas />

      {/* Layer 4 — soft contrast vignette (not opaque) */}
      <div className="absolute inset-0 landing-bg-vignette hidden md:block" aria-hidden />
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background:
            'linear-gradient(to bottom, rgba(3, 7, 18, 0.35) 0%, rgba(5, 10, 22, 0.55) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[18%] pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(2, 4, 12, 0.28) 0%, transparent 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[10%] pointer-events-none"
        style={{
          background: 'linear-gradient(to bottom, rgba(2, 4, 12, 0.3) 0%, transparent 100%)',
        }}
      />
    </div>
  )
})