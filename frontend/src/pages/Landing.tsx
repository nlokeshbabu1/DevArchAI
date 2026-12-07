import { motion, useInView } from 'framer-motion'
import {
  ArrowRight,
  Brain,
  Check,
  GitBranch,
  Search,
  Shield,
} from 'lucide-react'
import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'

import { AIAssistantSection } from '../components/landing/AIAssistantSection'
import { FAQ } from '../components/landing/FAQ'
import { HeroVideo } from '../components/landing/HeroVideo'
import { LandingPageBackground } from '../components/landing/LandingPageBackground'
import { HeroProductPreview, LandingProductPreview } from '../components/landing/LandingProductPreview'
import { MagneticButton } from '../components/landing/MagneticButton'
import { Navbar } from '../components/landing/Navbar'
import { PlatformCapabilities } from '../components/landing/PlatformCapabilities'
import { PricingSection } from '../components/landing/PricingSection'
import { RepositoryIntegrationsSection } from '../components/landing/RepositoryIntegrationsSection'
import { SupportedTechnologiesSection } from '../components/landing/SupportedTechnologiesSection'
import { WhyDevArchAI } from '../components/landing/WhyDevArchAI'
import { Button } from '../components/ui-animated'
import { useProductConfigState } from '../hooks/useProductConfig'

function SectionDivider() {
  return (
    <div
      className="mx-auto h-px max-w-4xl bg-gradient-to-r from-transparent via-cyan-500/15 to-transparent"
      aria-hidden
    />
  )
}

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.09, ease: [0.16, 1, 0.3, 1] },
  }),
}

const storySteps = [
  {
    icon: GitBranch,
    title: 'Connect your repository',
    description: 'Sign up and connect GitHub or GitLab, or start from a public repository URL.',
    color: 'text-cyan-300',
    bg: 'bg-cyan-500/10',
  },
  {
    icon: Search,
    title: 'Analyse security and configuration risks',
    description:
      'DevArchAI detects technologies in the repo and runs registered scanners and policy checks for misconfigurations, secrets, and dependency issues.',
    color: 'text-blue-300',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Brain,
    title: 'Understand findings and improve production readiness',
    description:
      'Review severities and rule IDs as soon as the security phase completes. Optional AI remediation augments eligible scanner findings.',
    color: 'text-indigo-300',
    bg: 'bg-indigo-500/10',
  },
]

function StoryStep({
  step,
  index,
  isLast,
}: {
  step: (typeof storySteps)[0]
  index: number
  isLast: boolean
}) {
  const Icon = step.icon
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })

  return (
    <motion.div
      ref={ref}
      className="relative flex gap-6 pb-8"
      initial={{ opacity: 0, x: -16 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ delay: index * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {!isLast && (
        <div
          className="absolute bottom-0 left-6 top-14 w-px bg-gradient-to-b from-cyan-500/30 to-transparent"
          aria-hidden
        />
      )}
      <div className="relative shrink-0">
        <motion.div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] ${step.bg} backdrop-blur-sm`}
          whileHover={{ scale: 1.04 }}
          transition={{ duration: 0.2 }}
        >
          <Icon className={`h-5 w-5 ${step.color}`} aria-hidden />
        </motion.div>
        <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-cyan-500/30 bg-[#030711]">
          <span className="text-[8px] font-bold text-cyan-300">{index + 1}</span>
        </div>
      </div>
      <div className="flex-1 pt-1">
        <motion.div
          className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 backdrop-blur-md transition-colors duration-300 hover:border-cyan-500/20"
          whileHover={{ y: -2 }}
        >
          <h3 className="mb-1 text-base font-semibold text-white">{step.title}</h3>
          <p className="text-sm leading-relaxed text-slate-400">{step.description}</p>
        </motion.div>
      </div>
    </motion.div>
  )
}

export function Landing() {
  const navigate = useNavigate()
  const { config } = useProductConfigState()

  const handleStartScan = useCallback(() => {
    navigate('/register')
  }, [navigate])

  const explorePlatform = useCallback(() => {
    document.getElementById('product-preview')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const trustMarkers = config.beta_access_mode
    ? ['Free access during Beta', 'No payment during Beta', 'Usage limits apply']
    : ['No credit card required', 'Free tier available', 'Instant results']

  useEffect(() => {
    if (window.location.hash) {
      return
    }
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#030711] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>
      <LandingPageBackground />
      <div className="relative z-[1]">
        <Navbar />

        <main id="main-content">
          {/* Hero */}
          <section className="relative overflow-hidden pb-16 pt-24 lg:pb-24 lg:pt-32">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 50% 42% at 18% 32%, rgba(56, 189, 248, 0.05), transparent 56%), radial-gradient(ellipse 48% 40% at 82% 22%, rgba(79, 141, 255, 0.045), transparent 52%)',
              }}
              aria-hidden
            />

            <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
                <div className="text-center lg:text-left">
                  <motion.div
                    custom={0}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="mb-6 flex justify-center lg:justify-start"
                  >
                    <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-white/[0.04] px-3 py-1.5 backdrop-blur-md">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      </span>
                      <span className="text-xs font-medium text-slate-300">
                        {config.beta_access_mode
                          ? config.beta_label || 'DevArchAI Beta — Free Access'
                          : 'AI-Powered DevSecOps Platform'}
                      </span>
                    </div>
                  </motion.div>

                  <motion.p
                    custom={0}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="mb-3 text-sm font-semibold tracking-wide text-cyan-300/90"
                  >
                    DevArchAI
                  </motion.p>

                  <motion.h1
                    custom={1}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="display-xl mb-6 text-balance text-white"
                  >
                    Ship Secure.{' '}
                    <span className="gradient-text">Build Reliable.</span>{' '}
                    Scale with Confidence.
                  </motion.h1>

                  <motion.p
                    custom={2}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="mx-auto mb-8 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg lg:mx-0"
                  >
                    Bring application security, infrastructure analysis and DevOps intelligence together in one platform.
                    Detect risks, understand findings and improve production readiness.
                  </motion.p>

                  <motion.div
                    custom={3}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="mb-8 flex flex-col flex-wrap justify-center gap-3 sm:flex-row lg:justify-start"
                  >
                    <MagneticButton onClick={handleStartScan}>
                      <Button
                        variant="primary"
                        size="lg"
                        className="btn-premium h-[50px] w-full px-7 text-sm font-semibold sm:w-auto"
                      >
                        {config.beta_access_mode ? 'Join Beta — Free' : 'Start Free Scan'}
                        <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
                      </Button>
                    </MagneticButton>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={explorePlatform}
                      className="btn-secondary-premium h-[50px] w-full px-7 text-sm font-semibold sm:w-auto"
                    >
                      Explore Platform
                    </Button>
                  </motion.div>

                  <motion.p
                    custom={3}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="mb-4 text-center text-xs text-slate-500 lg:text-left"
                  >
                    Registration required to connect private repositories and save scan history.
                  </motion.p>

                  <motion.div
                    custom={4}
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-400 lg:justify-start"
                  >
                    {trustMarkers.map((item) => (
                      <div key={item} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-400/80" aria-hidden />
                        <span>{item}</span>
                      </div>
                    ))}
                  </motion.div>
                </div>

                <HeroProductPreview />
              </div>
            </div>
          </section>

          <SectionDivider />

          <SupportedTechnologiesSection />
          <SectionDivider />

          <LandingProductPreview />
          <SectionDivider />

          <span id="features">
            <PlatformCapabilities />
          </span>
          <SectionDivider />

          <WhyDevArchAI />
          <SectionDivider />

          <section id="how-it-works" className="relative scroll-mt-20 py-16 lg:py-24">
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background: 'radial-gradient(ellipse 50% 40% at 80% 50%, rgba(79, 141, 255, 0.06), transparent 60%)',
              }}
              aria-hidden
            />
            <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
                <div className="lg:sticky lg:top-24">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="mb-3 text-sm font-medium text-cyan-300/90">How it works</p>
                    <h2 className="display-lg mb-4 text-white">Three steps to actionable security</h2>
                    <p className="max-w-lg text-base leading-relaxed text-slate-400">
                      Connect code, run scanners on detected technologies, and act on findings — with results available
                      when the security phase completes.
                    </p>
                  </motion.div>
                </div>
                <div className="relative">
                  {storySteps.map((step, index) => (
                    <StoryStep
                      key={step.title}
                      step={step}
                      index={index}
                      isLast={index === storySteps.length - 1}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
          <SectionDivider />

          <AIAssistantSection />
          <SectionDivider />

          <RepositoryIntegrationsSection />
          <SectionDivider />

          <section id="live-demo" className="relative scroll-mt-20 overflow-hidden py-16 lg:py-20">
            <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
              <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
                <h2 className="display-lg text-white">Walkthrough</h2>
                <p className="text-base text-slate-400">
                  Optional video overview of the scan flow — the in-app UI above reflects the live product.
                </p>
              </div>
              <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-white/[0.1] bg-[#060b16]/80 shadow-[0_32px_64px_-24px_rgba(0,0,0,0.65)] backdrop-blur-md">
                <HeroVideo />
              </div>
            </div>
          </section>
          <SectionDivider />

          <section id="pricing" className="scroll-mt-20">
            <PricingSection />
          </section>
          <SectionDivider />

          <div id="faq">
            <FAQ />
          </div>
          <SectionDivider />

          <section className="relative overflow-hidden py-16 lg:py-24">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 70% 60% at 50% 100%, rgba(56, 189, 248, 0.12), transparent 55%)',
              }}
              aria-hidden
            />
            <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
              <motion.div
                className="mx-auto max-w-3xl text-center"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <h2 className="display-lg mb-4 text-white">Make Every Deployment More Secure.</h2>
                <p className="mx-auto mb-6 max-w-xl text-base leading-relaxed text-slate-400">
                  Start with a free scan, connect your repositories, and see real findings from registered scanners.
                </p>
                <div className="flex flex-row flex-wrap justify-center gap-3">
                  <MagneticButton onClick={() => navigate('/register')}>
                    <Button variant="primary" size="lg" className="btn-premium h-[50px] px-7 text-sm font-semibold">
                      Start Your First Scan
                      <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
                    </Button>
                  </MagneticButton>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                    className="btn-secondary-premium h-[50px] px-7 text-sm font-semibold"
                  >
                    See How It Works
                  </Button>
                </div>
              </motion.div>
            </div>
          </section>
        </main>

        <footer
          className="border-t border-white/[0.08] py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]"
          role="contentinfo"
        >
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-4">
              <div className="col-span-2 md:col-span-1">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-cyan-500/20 bg-cyan-500/10">
                    <Shield className="h-3.5 w-3.5 text-cyan-300" aria-hidden />
                  </div>
                  <span className="text-sm font-semibold text-white">DevArchAI</span>
                </div>
                <p className="max-w-xs text-sm leading-relaxed text-slate-400">
                  AI-assisted DevSecOps for infrastructure-as-code and connected repositories.
                </p>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-white">Product</h4>
                <ul className="space-y-1 text-sm text-slate-400">
                  <li>
                    <a href="#features" className="block py-1.5 transition-colors hover:text-white">
                      Capabilities
                    </a>
                  </li>
                  <li>
                    <a href="#technologies" className="block py-1.5 transition-colors hover:text-white">
                      Technologies
                    </a>
                  </li>
                  <li>
                    <a href="#pricing" className="block py-1.5 transition-colors hover:text-white">
                      Pricing
                    </a>
                  </li>
                  <li>
                    <a href="#how-it-works" className="block py-1.5 transition-colors hover:text-white">
                      How it works
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-white">Resources</h4>
                <ul className="space-y-1 text-sm text-slate-400">
                  <li>
                    <a href="/docs" className="block py-1.5 transition-colors hover:text-white">
                      Documentation
                    </a>
                  </li>
                  <li>
                    <a href="/docs/ai-recommendations" className="block py-1.5 transition-colors hover:text-white">
                      AI Recommendations
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="block py-1.5 transition-colors hover:text-white">
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="mb-3 text-sm font-semibold text-white">Company</h4>
                <ul className="space-y-1 text-sm text-slate-400">
                  <li>
                    <a href="mailto:support@devarchai.com" className="block py-1.5 transition-colors hover:text-white">
                      Contact
                    </a>
                  </li>
                  <li>
                    <a href="/docs/getting-started" className="block py-1.5 transition-colors hover:text-white">
                      Acceptable Use
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="flex flex-col items-center justify-between gap-4 border-t border-white/[0.06] pt-6 sm:flex-row">
              <p className="text-xs text-slate-400">&copy; {new Date().getFullYear()} DevArchAI. All rights reserved.</p>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <a href="/docs/getting-started" className="py-1 transition-colors hover:text-white">
                  Acceptable Use
                </a>
                <a href="mailto:support@devarchai.com" className="py-1 transition-colors hover:text-white">
                  Contact Support
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}