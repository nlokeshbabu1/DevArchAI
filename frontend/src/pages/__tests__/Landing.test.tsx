import { render, screen, within, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, describe, it, expect, vi } from 'vitest'

import { clearProductConfigCache } from '../../hooks/useProductConfig'
import { api } from '../../lib/api'
import { Landing } from '../Landing'

vi.mock('../../lib/api', () => ({
  api: {
    get: vi.fn(),
  },
}))

// Mock react-router-dom
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  }
})

describe('Landing Page', () => {
  beforeEach(() => {
    clearProductConfigCache()
    vi.mocked(api.get).mockResolvedValue({
      data: {
        beta_access_mode: false,
        checkout_enabled: true,
        show_upgrade_prompts: true,
        beta_label: null,
      },
    })
  })

  const renderLanding = () => {
    return render(
      <BrowserRouter>
        <Landing />
      </BrowserRouter>,
    )
  }

  it('renders hero section with main heading', () => {
    renderLanding()
    const heroHeading = screen.getByRole('heading', { level: 1 })
    expect(heroHeading.textContent).toMatch(/ship secure/i)
    expect(heroHeading.textContent).toMatch(/scale with confidence/i)
  })

  it('renders CTA buttons', () => {
    renderLanding()
    expect(screen.getAllByText(/Start Free Scan/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Explore Platform/i)).toBeInTheDocument()
    expect(screen.getByText(/Start Your First Scan/i)).toBeInTheDocument()
  })

  it('renders hero trust markers', () => {
    renderLanding()
    expect(screen.getByText('No credit card required')).toBeInTheDocument()
    expect(screen.getByText('Free tier available')).toBeInTheDocument()
    expect(screen.getByText('Instant results')).toBeInTheDocument()
  })

  it('renders how-it-works section with pipeline steps', () => {
    renderLanding()
    const sectionHeading = screen
      .getAllByRole('heading', { level: 2 })
      .find((h) => /three steps to actionable security/i.test(h.textContent || ''))
    expect(sectionHeading).toBeDefined()
    expect(screen.getByText('Connect your repository')).toBeInTheDocument()
    expect(screen.getByText('Analyse security and configuration risks')).toBeInTheDocument()
    expect(screen.getByText('Understand findings and improve production readiness')).toBeInTheDocument()
  })

  it('renders supported technologies section', () => {
    renderLanding()
    expect(screen.getAllByText('Docker').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Kubernetes').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Terraform').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('GitHub Actions').length).toBeGreaterThanOrEqual(1)
  })

  it('renders product capabilities', () => {
    renderLanding()
    const features = within(document.getElementById('features') as HTMLElement)
    expect(features.getByText('Infrastructure as Code')).toBeInTheDocument()
    expect(features.getByText('Secret detection')).toBeInTheDocument()
    expect(screen.getByText(/Security intelligence/i)).toBeInTheDocument()
  })

  it('renders pricing plans', async () => {
    renderLanding()
    const pricing = within(document.getElementById('pricing') as HTMLElement)
    await waitFor(() => {
      expect(pricing.getByText('Free')).toBeInTheDocument()
    })
    expect(pricing.getByText('$0')).toBeInTheDocument()
    expect(pricing.getByText('Plus')).toBeInTheDocument()
    expect(pricing.getByText('$12')).toBeInTheDocument()
    expect(pricing.getByText('Pro')).toBeInTheDocument()
    expect(pricing.getByText('$29')).toBeInTheDocument()
    expect(pricing.getAllByText('Enterprise').length).toBeGreaterThanOrEqual(1)
    expect(pricing.getByText('Custom')).toBeInTheDocument()
  })

  it('renders final call-to-action section', () => {
    renderLanding()
    const ctaHeading = screen
      .getAllByRole('heading', { level: 2 })
      .find((h) => /make every deployment more secure/i.test(h.textContent || ''))
    expect(ctaHeading).toBeDefined()
    expect(screen.getByText(/See How It Works/i)).toBeInTheDocument()
  })

  it('has proper navigation header', () => {
    renderLanding()
    expect(screen.getAllByText(/DevArchAI/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText(/Log In/i)).toBeInTheDocument()
  })

  it('renders walkthrough and product preview', () => {
    renderLanding()
    expect(screen.getByText(/Walkthrough/i)).toBeInTheDocument()
    expect(screen.getByText(/Product preview/i)).toBeInTheDocument()
  })

  it('has a footer with compliance links', () => {
    renderLanding()
    expect(screen.getByText(/All rights reserved/i)).toBeInTheDocument()
    expect(screen.getByText('Documentation')).toBeInTheDocument()
    expect(screen.getAllByText('Acceptable Use').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Contact Support')).toBeInTheDocument()
  })

  it('does not render a full-page background video on the landing page', () => {
    renderLanding()
    const background = screen.getByTestId('landing-page-background')
    expect(background.querySelector('video')).toBeNull()
    expect(background.querySelector('canvas')).not.toBeNull()
  })
})