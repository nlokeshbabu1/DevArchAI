import { expect, test } from '@playwright/test'
import fs from 'fs'
import path from 'path'

const SCREENSHOT_DIR = '.landing-screenshots'

test.describe('Landing background verification', () => {
  test('cinematic network visible; scroll at top; motion over time', async ({ page }) => {
    await page.addInitScript(() => {
      window.history.scrollRestoration = 'manual'
    })

    await page.goto('/')
    await page.evaluate(() => window.scrollTo(0, 0))

    await expect(page.getByRole('heading', { level: 1 })).toContainText(/scale with confidence/i)
    await expect(page.getByText(/AI-Powered DevSecOps Platform/i).first()).toBeVisible()

    await expect(page.locator('[data-testid="landing-page-background"] video')).toHaveCount(0)

    const scrollY = await page.evaluate(() => window.scrollY)
    expect(scrollY).toBe(0)

    await page.setViewportSize({ width: 1440, height: 900 })

    const canvas = page.locator('[data-testid="landing-page-background"] canvas')
    await expect(canvas).toHaveCount(1)

    const box = await canvas.boundingBox()
    expect(box?.width).toBeGreaterThan(1200)
    expect(box?.height).toBeGreaterThan(700)

    await page.waitForTimeout(400)
    const t0Shot = path.join(SCREENSHOT_DIR, 'landing-desktop-1440x900-t0-cinematic.png')
    await page.screenshot({ path: t0Shot, fullPage: false })

    await page.waitForTimeout(3200)
    const t3Shot = path.join(SCREENSHOT_DIR, 'landing-desktop-1440x900-t3s-cinematic.png')
    await page.screenshot({ path: t3Shot, fullPage: false })

    const [buf0, buf3] = await Promise.all([fs.promises.readFile(t0Shot), fs.promises.readFile(t3Shot)])
    expect(buf0.equals(buf3)).toBe(false)

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'landing-desktop-1440x900-fullpage-cinematic.png'),
      fullPage: true,
    })

    await expect(page.getByText(/Start Free Scan/i).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /log in/i })).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(800)
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'landing-mobile-390x844-cinematic.png'),
      fullPage: false,
    })
  })
})