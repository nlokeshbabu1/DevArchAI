import { expect, test } from '@playwright/test'
import path from 'path'

const OUT = '.landing-screenshots'

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900, fitViewport: true },
  { name: 'laptop-1366x768', width: 1366, height: 768, fitViewport: true },
  { name: 'laptop-1280x720', width: 1280, height: 720, fitViewport: true },
  { name: 'laptop-1024x768', width: 1024, height: 768, fitViewport: true },
  { name: 'tablet-768x1024', width: 768, height: 1024, fitViewport: false },
  { name: 'mobile-390x844', width: 390, height: 844, fitViewport: false },
  { name: 'mobile-360x740', width: 360, height: 740, fitViewport: false },
] as const

async function assertNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => {
    const sw = document.documentElement.scrollWidth
    const cw = document.documentElement.clientWidth
    return sw - cw
  })
  expect(overflow).toBeLessThanOrEqual(2)
}

async function assertFitsViewport(page: import('@playwright/test').Page) {
  const metrics = await page.evaluate(() => ({
    viewportHeight: window.innerHeight,
    documentHeight: document.documentElement.scrollHeight,
    scrollY: window.scrollY,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
  }))
  expect(metrics.scrollY).toBe(0)
  expect(metrics.horizontalOverflow).toBe(false)
  expect(metrics.documentHeight).toBeLessThanOrEqual(metrics.viewportHeight + 1)
}

test.describe('Auth layout responsive verification', () => {
  for (const vp of VIEWPORTS) {
    test(`login ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/login')
      await page.evaluate(() => window.scrollTo(0, 0))

      await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
      await expect(page.getByRole('button', { name: /login with github/i })).toBeVisible()
      await expect(page.getByRole('button', { name: /^sign in$/i })).toBeVisible()

      await assertNoHorizontalOverflow(page)
      if (vp.fitViewport) {
        await assertFitsViewport(page)
      }

      const card = page.locator('.auth-form-card--login').first()
      await expect(card).toBeVisible()
      const box = await card.boundingBox()
      expect(box?.y ?? 0).toBeGreaterThanOrEqual(0)

      await page.screenshot({
        path: path.join(OUT, `login-${vp.name}-v2.png`),
        fullPage: false,
      })
    })
  }

  for (const vp of VIEWPORTS) {
    test(`register ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await page.goto('/register')
      await page.evaluate(() => window.scrollTo(0, 0))

      await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible()
      await expect(page.locator('#reg-email')).toBeVisible()
      await expect(page.locator('#reg-username')).toBeVisible()
      await expect(page.locator('#reg-password')).toBeVisible()
      await expect(page.locator('#reg-confirm')).toBeVisible()
      await expect(page.getByRole('button', { name: /create account/i })).toBeVisible()
      await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible()

      await assertNoHorizontalOverflow(page)
      if (vp.fitViewport) {
        await assertFitsViewport(page)
        await expect(page.getByRole('button', { name: /create account/i })).toBeInViewport()
        await expect(page.getByRole('link', { name: /sign in/i })).toBeInViewport()
      }

      await page.screenshot({
        path: path.join(OUT, `register-${vp.name}-v2.png`),
        fullPage: false,
      })
    })
  }
})