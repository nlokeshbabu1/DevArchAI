import { motion } from 'framer-motion'
import {
  Box,
  Brain,
  Cloud,
  FileCode,
  GitBranch,
  Hexagon,
  Layers,
  Lock,
  Radar,
  Shield,
} from 'lucide-react'
import { memo } from 'react'

import { cn } from '../../lib/utils'

interface Capability {
  id: string
  title: string
  icon: React.ElementType
  description: string
  accent: string
}

const capabilities: Capability[] = [
  {
    id: 'iac',
    title: 'Infrastructure as Code',
    icon: Layers,
    description: 'Terraform and related IaC checked with policy rules and Checkov-backed scanners in your repository.',
    accent: 'border-indigo-500/20 hover:border-indigo-400/40 hover:shadow-[0_0_24px_-8px_rgba(99,102,241,0.35)]',
  },
  {
    id: 'kubernetes',
    title: 'Kubernetes security',
    icon: Hexagon,
    description: 'Manifests and cluster-oriented configs evaluated against security baselines.',
    accent: 'border-purple-500/20 hover:border-purple-400/40 hover:shadow-[0_0_24px_-8px_rgba(168,85,247,0.3)]',
  },
  {
    id: 'docker',
    title: 'Docker security',
    icon: Box,
    description: 'Dockerfiles and container-related files analyzed for common misconfigurations.',
    accent: 'border-cyan-500/20 hover:border-cyan-400/40 hover:shadow-[0_0_24px_-8px_rgba(34,211,238,0.3)]',
  },
  {
    id: 'cicd',
    title: 'CI/CD security',
    icon: GitBranch,
    description: 'GitHub Actions, GitLab CI, and Jenkinsfile detection for unsafe pipeline patterns.',
    accent: 'border-emerald-500/20 hover:border-emerald-400/40 hover:shadow-[0_0_24px_-8px_rgba(52,211,153,0.25)]',
  },
  {
    id: 'deps',
    title: 'Dependency analysis',
    icon: FileCode,
    description: 'Trivy scans surface known vulnerabilities and misconfigurations in dependencies and images.',
    accent: 'border-orange-500/20 hover:border-orange-400/40 hover:shadow-[0_0_24px_-8px_rgba(251,146,60,0.25)]',
  },
  {
    id: 'secrets',
    title: 'Secret detection',
    icon: Lock,
    description: 'Gitleaks and policy rules flag hardcoded tokens and credentials before they reach production.',
    accent: 'border-red-500/20 hover:border-red-400/40 hover:shadow-[0_0_24px_-8px_rgba(248,113,113,0.25)]',
  },
  {
    id: 'cloud',
    title: 'Cloud security',
    icon: Cloud,
    description: 'AWS account integration for live posture where enabled; additional providers are on the roadmap.',
    accent: 'border-violet-500/20 hover:border-violet-400/40 hover:shadow-[0_0_24px_-8px_rgba(139,92,246,0.3)]',
  },
  {
    id: 'ai',
    title: 'AI-assisted findings analysis',
    icon: Brain,
    description: 'Eligible scanner findings receive RAG-backed explanations and remediation; informational items stay visible without LLM output.',
    accent: 'border-primary/25 hover:border-primary/45 hover:shadow-[0_0_28px_-8px_rgba(124,92,255,0.4)]',
  },
]

const CapabilityCard = memo(function CapabilityCard({
  cap,
  index,
}: {
  cap: Capability
  index: number
}) {
  const Icon = cap.icon

  return (
    <motion.article
      className={cn(
        'group relative rounded-2xl border bg-white/[0.02] p-6 backdrop-blur-md',
        'transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
        cap.accent,
      )}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: index * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 50%)',
        }}
        aria-hidden
      />
      <div className="relative space-y-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.08] bg-cyan-500/[0.06]">
          <Icon className="h-5 w-5 text-cyan-200/90" aria-hidden />
        </div>
        <h3 className="text-base font-semibold text-white">{cap.title}</h3>
        <p className="text-sm leading-relaxed text-slate-400">{cap.description}</p>
      </div>
    </motion.article>
  )
})

export function PlatformCapabilities() {
  return (
    <section className="relative py-20 lg:py-28">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent"
        aria-hidden
      />
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-3xl space-y-4 text-center">
          <motion.div
            className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/[0.06] px-4 py-2"
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <Radar className="h-4 w-4 text-cyan-300" aria-hidden />
            <span className="text-sm font-medium text-cyan-200/90">Product capabilities</span>
          </motion.div>
          <h2 className="display-lg text-balance text-white">
            One platform for DevSecOps depth
          </h2>
          <p className="text-base leading-relaxed text-slate-400">
            Scanners and integrations registered in DevArchAI today — no fabricated counts or unshipped features.
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((cap, index) => (
            <CapabilityCard key={cap.id} cap={cap} index={index} />
          ))}
        </div>

        <p className="mx-auto mt-8 flex max-w-2xl items-center justify-center gap-2 text-center text-xs text-slate-500">
          <Shield className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
          Findings originate from registered scan engines; AI analysis applies to eligible items after the security phase completes.
        </p>
      </div>
    </section>
  )
}