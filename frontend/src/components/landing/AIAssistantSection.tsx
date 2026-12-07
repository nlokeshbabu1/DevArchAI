import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Bot,
  CheckCircle,
  FileText,
  GitBranch,
  Layers,
  ListOrdered,
  Scan,
  Shield,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { memo } from 'react'

import { cn } from '../../lib/utils'

const intelligencePoints = [
  {
    icon: ListOrdered,
    title: 'Severity prioritization',
    description: 'Scanner findings grouped by critical, high, medium, and low so you triage what blocks release first.',
    color: 'text-red-300',
  },
  {
    icon: GitBranch,
    title: 'Repository-aware context',
    description: 'Rule IDs and file paths tied to the branch and repo you scanned — not generic placeholders.',
    color: 'text-cyan-300',
  },
  {
    icon: Wrench,
    title: 'Remediation guidance',
    description: 'Eligible items can receive AI-backed fix suggestions after the security phase; scanner text remains the source of truth.',
    color: 'text-emerald-300',
  },
  {
    icon: Layers,
    title: 'Infrastructure visibility',
    description: 'Terraform, Kubernetes, Docker, and CI/CD configs surfaced together in one results view.',
    color: 'text-indigo-300',
  },
  {
    icon: Scan,
    title: 'CI/CD security checks',
    description: 'Workflow and pipeline definitions analyzed for unsafe patterns in GitHub Actions, GitLab CI, and related files.',
    color: 'text-amber-300',
  },
]

const IntelCard = memo(function IntelCard({
  point,
  index,
}: {
  point: (typeof intelligencePoints)[0]
  index: number
}) {
  const Icon = point.icon
  return (
    <motion.li
      className="flex gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 backdrop-blur-sm transition-colors hover:border-cyan-500/20"
      initial={{ opacity: 0, x: -12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: index * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={cn('rounded-lg border border-white/[0.08] bg-white/[0.04] p-2', point.color)}>
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-white">{point.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">{point.description}</p>
      </div>
    </motion.li>
  )
})

export function AIAssistantSection() {
  return (
    <section id="security-intelligence" className="relative scroll-mt-20 py-20 lg:py-28">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(56, 189, 248, 0.04), transparent 70%)',
        }}
        aria-hidden
      />
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-14 space-y-4 text-center">
          <motion.div
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.03] px-4 py-2"
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <Shield className="h-4 w-4 text-cyan-300" aria-hidden />
            <span className="text-sm font-medium text-slate-300">Security intelligence</span>
          </motion.div>
          <h2 className="display-lg text-white">From scanner signal to production readiness</h2>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-400">
            Scanner engines report findings first. DevArchAI layers prioritization, context, and optional AI analysis on
            top — clearly separated in the UI.
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-start">
          <ul className="space-y-3" role="list">
            {intelligencePoints.map((point, index) => (
              <IntelCard key={point.title} point={point} index={index} />
            ))}
          </ul>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#060b16]/90 shadow-[0_40px_80px_-32px_rgba(0,0,0,0.7)] backdrop-blur-xl">
              <div className="flex items-center gap-2 border-b border-white/[0.08] bg-white/[0.02] px-4 py-3">
                <div className="flex gap-1.5" aria-hidden>
                  <div className="h-2.5 w-2.5 rounded-full bg-red-500/50" />
                  <div className="h-2.5 w-2.5 rounded-full bg-amber-500/50" />
                  <div className="h-2.5 w-2.5 rounded-full bg-emerald-500/50" />
                </div>
                <span className="ml-2 text-xs text-slate-500">Findings explorer · illustrative</span>
              </div>

              <div className="space-y-4 p-5">
                <div className="rounded-xl border border-orange-500/25 bg-orange-500/[0.06] p-3">
                  <div className="mb-1 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-orange-300" aria-hidden />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-orange-200/90">
                      Scanner finding
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-500">CKV_AWS_21</p>
                  <p className="text-sm font-medium text-white">S3 bucket ACL allows public access</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Reported by Checkov from your IaC — severity and rule metadata from the scan engine.
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
                  <div className="mb-1 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-300" aria-hidden />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-200/90">
                      DevArchAI analysis
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    Explains why the misconfiguration matters for your Terraform module and suggests a block public
                    access resource when the finding is eligible for LLM remediation.
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-indigo-200/80">
                    <Bot className="h-3.5 w-3.5" aria-hidden />
                    <span>Runs after scan completion — does not replace scanner output</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" aria-hidden />
                    Export within plan limits
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden />
                    Results available when security phase completes
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}