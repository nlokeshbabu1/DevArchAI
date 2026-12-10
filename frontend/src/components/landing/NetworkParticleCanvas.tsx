import { useReducedMotion } from 'framer-motion'
import { memo, useEffect, useRef } from 'react'

const CYAN = { r: 56, g: 189, b: 248 }
const BLUE = { r: 59, g: 130, b: 246 }
const ELECTRIC = { r: 96, g: 165, b: 250 }

const MAX_VELOCITY = 0.42
const LINK_DISTANCE_DESKTOP = 152
const LINK_DISTANCE_TABLET = 132

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
  pulseRate: number
  size: number
  depth: number
}

interface LinePulse {
  i: number
  j: number
  pos: number
  speed: number
}

type NetworkParticleVariant = 'landing' | 'auth'

function particleCountFor(width: number, variant: NetworkParticleVariant): number {
  if (variant === 'auth') {
    if (width < 768) {
      return 24
    }
    if (width < 1024) {
      return 40
    }
    if (width < 1440) {
      return 52
    }
    return 58
  }
  if (width < 768) {
    return 38
  }
  if (width < 1024) {
    return 62
  }
  if (width < 1440) {
    return 78
  }
  return 92
}

function linkDistanceFor(width: number): number {
  return width >= 1024 ? LINK_DISTANCE_DESKTOP : LINK_DISTANCE_TABLET
}

function initParticles(width: number, height: number, count: number): Particle[] {
  return Array.from({ length: count }, () => {
    const depth = 0.55 + Math.random() * 0.45
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * MAX_VELOCITY * depth,
      vy: (Math.random() - 0.5) * MAX_VELOCITY * depth,
      phase: Math.random() * Math.PI * 2,
      pulseRate: 0.001 + Math.random() * 0.0016,
      size: 1.4 + depth * 2.2,
      depth,
    }
  })
}

function spawnPulse(particles: Particle[], pulses: LinePulse[], linkDist: number) {
  if (particles.length < 2) {
    return
  }
  const i = Math.floor(Math.random() * particles.length)
  const neighbors: number[] = []
  for (let j = 0; j < particles.length; j++) {
    if (i === j) {
      continue
    }
    const dx = particles[i].x - particles[j].x
    const dy = particles[i].y - particles[j].y
    if (Math.hypot(dx, dy) < linkDist) {
      neighbors.push(j)
    }
  }
  if (neighbors.length === 0) {
    return
  }
  const j = neighbors[Math.floor(Math.random() * neighbors.length)]
  pulses.push({
    i,
    j,
    pos: Math.random() < 0.5 ? 0 : 1,
    speed: 0.004 + Math.random() * 0.006,
  })
}

interface NetworkParticleCanvasProps {
  /** Lower density for auth pages — default preserves landing behavior. */
  variant?: NetworkParticleVariant
  className?: string
}

export const NetworkParticleCanvas = memo(function NetworkParticleCanvas({
  variant = 'landing',
  className,
}: NetworkParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const prefersReducedMotion = useReducedMotion()

  useEffect(() => {
    if (prefersReducedMotion || import.meta.env.MODE === 'test') {
      return
    }

    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) {
      return
    }

    let particles: Particle[] = []
    let pulses: LinePulse[] = []
    let frameId = 0
    let visible = true
    let docVisible = true
    const startMs = performance.now()
    let linkDist = LINK_DISTANCE_DESKTOP
    let spawnTimer = 0

    const resize = () => {
      const parent = canvas.parentElement
      const w = parent?.clientWidth ?? window.innerWidth
      const h = parent?.clientHeight ?? window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      linkDist = linkDistanceFor(w)
      particles = initParticles(w, h, particleCountFor(w, variant))
      pulses = []
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { threshold: 0.01 },
    )
    observer.observe(canvas)

    const resizeObserver = new ResizeObserver(() => resize())
    const mountParent = canvas.parentElement
    if (mountParent) {
      resizeObserver.observe(mountParent)
    }

    const onVisibility = () => {
      docVisible = !document.hidden
    }
    document.addEventListener('visibilitychange', onVisibility)

    const drawLinks = (w: number, h: number, elapsed: number) => {
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 0.00065)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i]
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const dist = Math.hypot(dx, dy)
          if (dist >= linkDist) {
            continue
          }
          const fade = 1 - dist / linkDist
          const depthMix = (a.depth + b.depth) * 0.5
          const alpha = fade * (0.1 + depthMix * 0.11) * breathe
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.strokeStyle = `rgba(${BLUE.r}, ${BLUE.g}, ${BLUE.b}, ${alpha})`
          ctx.lineWidth = 0.85 + depthMix * 0.35
          ctx.stroke()
        }
      }
    }

    const drawPulses = () => {
      for (let k = pulses.length - 1; k >= 0; k--) {
        const pulse = pulses[k]
        const a = particles[pulse.i]
        const b = particles[pulse.j]
        if (!a || !b) {
          pulses.splice(k, 1)
          continue
        }
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy)
        if (dist > linkDist * 1.15) {
          pulses.splice(k, 1)
          continue
        }

        pulse.pos += pulse.speed
        if (pulse.pos > 1.12) {
          pulses.splice(k, 1)
          continue
        }

        const px = a.x + dx * pulse.pos
        const py = a.y + dy * pulse.pos
        const seg = Math.min(28, dist * 0.22)
        const t0 = Math.max(0, pulse.pos - seg / dist)
        const x0 = a.x + dx * t0
        const y0 = a.y + dy * t0

        const grad = ctx.createLinearGradient(x0, y0, px, py)
        grad.addColorStop(0, 'rgba(56, 189, 248, 0)')
        grad.addColorStop(0.35, 'rgba(125, 211, 252, 0.38)')
        grad.addColorStop(1, 'rgba(191, 233, 255, 0.62)')
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(px, py)
        ctx.stroke()

        const glow = ctx.createRadialGradient(px, py, 0, px, py, 10)
        glow.addColorStop(0, 'rgba(186, 230, 253, 0.5)')
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(px, py, 10, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const drawNodes = (elapsed: number) => {
      for (const p of particles) {
        const energy = 0.5 + 0.5 * Math.sin(elapsed * p.pulseRate + p.phase)
        const radius = p.size * (0.85 + energy * 0.35)
        const coreAlpha = 0.26 + p.depth * 0.22 + energy * 0.1
        const glowRadius = radius * (4.5 + energy * 2)

        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius)
        glow.addColorStop(0, `rgba(${CYAN.r}, ${CYAN.g}, ${CYAN.b}, ${coreAlpha * 0.38})`)
        glow.addColorStop(0.4, `rgba(${ELECTRIC.r}, ${ELECTRIC.g}, ${ELECTRIC.b}, ${coreAlpha * 0.14})`)
        glow.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2)
        ctx.fill()

        ctx.beginPath()
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(186, 230, 253, ${coreAlpha})`
        ctx.fill()
      }
    }

    const draw = (now: number) => {
      frameId = window.requestAnimationFrame(draw)
      if (!visible || !docVisible) {
        return
      }

      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      if (w <= 0 || h <= 0) {
        return
      }

      const elapsed = now - startMs

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x <= 2 || p.x >= w - 2) {
          p.vx *= -1
        }
        if (p.y <= 2 || p.y >= h - 2) {
          p.vy *= -1
        }
      }

      spawnTimer += 16
      const pulseCap = variant === 'auth' ? 4 : 6
      const pulseInterval = variant === 'auth' ? 1400 : 900
      if (spawnTimer > pulseInterval && pulses.length < pulseCap) {
        spawnPulse(particles, pulses, linkDist)
        spawnTimer = 0
      }

      ctx.clearRect(0, 0, w, h)
      drawLinks(w, h, elapsed)
      drawPulses()
      drawNodes(elapsed)
    }

    resize()
    window.addEventListener('resize', resize)
    frameId = window.requestAnimationFrame(draw)

    return () => {
      window.removeEventListener('resize', resize)
      resizeObserver.disconnect()
      window.cancelAnimationFrame(frameId)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [prefersReducedMotion, variant])

  if (prefersReducedMotion) {
    return (
      <div
        className="landing-network-fallback absolute inset-0 pointer-events-none opacity-90"
        aria-hidden
      />
    )
  }

  return (
    <canvas
      ref={canvasRef}
      className={`landing-particle-canvas absolute inset-0 h-full w-full pointer-events-none ${className ?? ''}`}
      aria-hidden
    />
  )
})