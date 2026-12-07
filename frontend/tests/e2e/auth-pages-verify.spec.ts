import { expect, test } from '@playwright/test'
import path from 'path'

const OUT = '.landing-screenshots'

async function shot(page: import('@playwright/test').Page, name: string, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(OUT, name), fullPage: false })
}

test.describe('Auth pages visual verification', () => {
  test('landing + login + register screenshots and scroll checks', async ({ page }) => {
    await page.goto('/')
    await shot(page, 'landing-desktop-1440x900-balanced.png', { width: 1440, height: 900 })

    await page.goto('/login')
    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /login with github/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /login with gitlab/i })).toBeVisible()
    await shot(page, 'login-desktop-1440x900.png', { width: 1440, height: 900 })
    await shot(page, 'login-desktop-1280x720.png', { width: 1280, height: 720 })
    await shot(page, 'login-tablet-768x1024.png', { width: 768, height: 1024 })
    await shot(page, 'login-mobile-390x844.png', { width: 390, height: 844 })

    await page.goto('/register')
    await expect(page.getByRole('heading', { name: /create your account/i })).toBeVisible()
    await expect(page.locator('[data-testid="auth-page-background"]')).toHaveCount(1)

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.evaluate(() => window.scrollTo(0, 0))
    const headingBox = await page.getByRole('heading', { name: /create your account/i }).boundingBox()
    expect(headingBox?.y ?? 0).toBeGreaterThanOrEqual(0)

    await page.locator('#reg-email').scrollIntoViewIfNeeded()
    await expect(page.locator('#reg-email')).toBeVisible()

    await page.locator('#reg-confirm').scrollIntoViewIfNeeded()
    await expect(page.locator('#reg-confirm')).toBeVisible()

    await page.getByRole('button', { name: /create account/i }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: /create account/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /sign in/i })).toBeVisible()

    await shot(page, 'register-desktop-1440x900.png', { width: 1440, height: 900 })
    await shot(page, 'register-desktop-1280x720.png', { width: 1280, height: 720 })
    await shot(page, 'register-tablet-768x1024.png', { width: 768, height: 1024 })
    await shot(page, 'register-mobile-390x844.png', { width: 390, height: 844 })

    await page.setViewportSize({ width: 1280, height: 720 })
    const submit = page.getByRole('button', { name: /create account/i })
    await submit.scrollIntoViewIfNeeded()
    await expect(submit).toBeInViewport()
  })
})