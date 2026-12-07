import { motion } from 'framer-motion'
import { Brain, GitBranch, LayoutDashboard, Radar, Sparkles, Workflow } from 'lucide-react'

const benefits = [
  {
    icon: Radar,
    title: 'Registered scanners',
    description: 'Checkov, Trivy, and Gitleaks run through the same scan pipeline you use in the dashboard.',
  },
  {
    icon: GitBranch,
    title: 'Repository context',
    description: 'GitHub and GitLab integrations connect source control so scans run on real project layouts.',
  },
  {
    icon: Workflow,
    title: 'Live scan progress',
    description: 'WebSocket-backed progress reflects backend pipeline states — not simulated percentages.',
  },
  {
    icon: Brain,
    title: 'AI when eligible',
    description: 'RAG-backed remediation for qualifying findings; scanner output remains visible for everything else.',
  },
  {
    icon: LayoutDashboard,
    title: 'Unified results',
    description: 'Severity breakdown, rule IDs, and remediation actions in one results experience.',
  },
  {
    icon: Sparkles,
    title: 'Exports & reports',
    description: 'Generate documentation and exports within your plan limits after scans complete.',
  },
]

export function WhyDevArchAI() {
  return (
    <section id="platform" className="relative py-16 lg:py-24 scroll-mt-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="mb-3 text-sm font-medium text-cyan-300/80">Why DevArchAI</p>
            <h2 className="display-lg mb-4 text-white">
              Security that matches how you ship
            </h2>
            <p className="mx-auto max-w-2xl text-base text-slate-400">
              Built for teams who need scanner truth, repository awareness, and actionable follow-up — without marketing fluff.
            </p>
          </motion.div>
        </div>

        <div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit, index) => {
            const Icon = benefit.icon
            return (
              <motion.div
                key={benefit.title}
                className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 backdrop-blur-sm transition-colors duration-300 hover:border-cyan-500/20 hover:bg-white/[0.035]"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: index * 0.06, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -2 }}
              >
                <div className="mb-3 w-fit rounded-lg border border-white/[0.08] bg-cyan-500/[0.06] p-2">
                  <Icon className="h-4 w-4 text-cyan-200" aria-hidden />
                </div>
                <h3 className="mb-1 text-sm font-semibold text-white">{benefit.title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{benefit.description}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}