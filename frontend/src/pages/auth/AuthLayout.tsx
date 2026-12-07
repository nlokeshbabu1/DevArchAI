import { motion } from 'framer-motion'
import { Box, Brain, Github, GitBranch, Hexagon, Layers, Lock, Shield } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'
import { Link } from 'react-router-dom'

import { AuthGlassPanel } from '../../components/auth/AuthGlassPanel'
import { AuthPageBackground } from '../../components/auth/AuthPageBackground'

const EASE_OUT = [0.16, 1, 0.3, 1] as const

const LOGIN_HIGHLIGHTS = [
  { icon: Layers, text: 'IaC & Terraform scanning', color: 'text-blue-300' },
  { icon: Hexagon, text: 'Kubernetes & Docker analysis', color: 'text-cyan-300' },
  { icon: Lock, text: 'Secrets & CI/CD checks', color: 'text-violet-300' },
] as const

const REGISTER_HIGHLIGHTS = [
  { icon: GitBranch, text: 'GitHub & GitLab OAuth', color: 'text-indigo-300' },
  { icon: Box, text: 'Repo security scans', color: 'text-sky-300' },
  { icon: Brain, text: 'AI-assisted triage', color: 'text-emerald-300' },
] as const

export type AuthPageVariant = 'login' | 'register'

interface AuthLayoutProps {
  children: ReactNode
  variant: AuthPageVariant
}

function AuthBrandPanel({
  variant,
  compact = false,
}: {
  variant: AuthPageVariant
  compact?: boolean
}) {
  const isLogin = variant === 'login'
  const highlights = isLogin ? LOGIN_HIGHLIGHTS : REGISTER_HIGHLIGHTS

  return (
    <div className={compact ? 'space-y-2' : 'space-y-4'}>
      <div>
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 p-2">
            <Shield className="h-5 w-5 text-cyan-300" aria-hidden />
          </div>
          <span className="text-base font-semibold text-white">DevArchAI</span>
        </Link>
        <h1
          className={`mt-3 font-bold text-white ${compact ? 'text-base' : 'text-xl xl:text-2xl leading-tight'}`}
        >
          {isLogin ? 'AI-Powered DevSecOps Platform' : 'Secure your infrastructure from the start.'}
        </h1>
        <p className={`mt-1.5 text-slate-400 ${compact ? 'text-[11px]' : 'text-xs leading-relaxed'}`}>
          {isLogin
            ? 'Scan repositories for misconfigurations, secrets, and dependency risks.'
            : 'Connect source control and run your first scan in minutes.'}
        </p>
      </div>

      {!compact && (
        <ul className="grid gap-1.5">
          {highlights.map((item, i) => (
            <motion.li
              key={item.text}
              className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.06 + i * 0.03, duration: 0.32, ease: EASE_OUT }}
            >
              <div className={`rounded-md border border-white/10 bg-black/20 p-1 ${item.color}`}>
                <item.icon className="h-3.5 w-3.5" aria-hidden />
              </div>
              <span className="text-xs font-medium text-slate-200">{item.text}</span>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function AuthLayout({ children, variant }: AuthLayoutProps) {
  useEffect(() => {
    document.body.classList.add('auth-route-active')
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    return () => document.body.classList.remove('auth-route-active')
  }, [variant])

  return (
    <div className="auth-page-root relative w-full text-slate-100" data-auth-variant={variant}>
      <AuthPageBackground variant={variant} />

      <div className="auth-page-grid relative z-[1]">
        <aside
          className={`auth-brand-panel auth-brand-panel--${variant} auth-brand-aside hidden lg:flex lg:flex-col lg:justify-center`}
        >
          <div className="auth-brand-aside-glow pointer-events-none" aria-hidden />
          <AuthBrandPanel variant={variant} />
          <p className="mt-4 text-[11px] text-slate-500">
            <Github className="mr-1 inline h-3 w-3 opacity-70" aria-hidden />
            GitHub & GitLab supported
          </p>
        </aside>

        <main className="auth-form-main min-w-0">
          <div className="border-b border-white/10 bg-slate-950/85 px-4 py-2 backdrop-blur-md lg:hidden">
            <AuthBrandPanel variant={variant} compact />
          </div>

          <div className="auth-form-stage auth-form-stage--fit">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              <AuthGlassPanel variant={variant}>{children}</AuthGlassPanel>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  )
}