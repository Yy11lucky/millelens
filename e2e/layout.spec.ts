import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
test('No horizontal overflow at phone, tablet and desktop widths', async ({ page }) => {
  test.setTimeout(100000)
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/')
  for (const path of [
    'read/POINT/safety/en',
    'read/DAPA-CKD/primary/zh',
    'read/SELECT/safety/en',
    'library/POINT/safety/zh',
    'compose/DAPA-CKD/primary/en',
    'check/POINT/safety/en',
  ]) {
    await page.goto('/#' + path)
    const [route, id, , lang] = path.split('/')
    await expect(page.locator('html')).toHaveAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en')
    await expect(page).toHaveTitle(new RegExp(id))
    await expect(page.locator('nav button[aria-current]')).toHaveCount(1)
    await expect(
      page.locator('nav button').nth(['read', 'check', 'library', 'compose'].indexOf(route)),
    ).toHaveAttribute('aria-current', 'page')
    for (const width of [320, 360, 390, 520, 680, 768, 940, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      const invalid = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'main,header,.panel,.hero-content,.arm,.book,.actions,fieldset,.hero-kicker,.amount,.difference,nav,.bar,.inputs,.example-row',
          ),
        )
          .filter((n) => n.scrollWidth > n.clientWidth + 2)
          .map((n) => n.tagName + '.' + n.className + ' ' + n.scrollWidth + '>' + n.clientWidth),
      )
      expect.soft(invalid, path + ' at ' + width).toEqual([])
    }
  }
})
for (const route of ['read', 'check', 'library', 'compose']) {
  test('Automated accessibility scan · ' + route, async ({ page }) => {
    await page.goto('/#' + route + '/SELECT/primary/zh')
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(
      results.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => [n.target, n.failureSummary]),
      })),
    ).toEqual([])
  })
}

test('Custom labels and full-range counts stay inside a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/#compose/SELECT/primary/en')
  const fields = {
    a: 'A'.repeat(75),
    b: 'B'.repeat(70),
    outcome: 'C'.repeat(72),
    period: 'D'.repeat(75),
    an: '1000000000',
    ae: '999999999',
    be: '100000',
    bn: '1000000',
  }
  for (const [key, value] of Object.entries(fields))
    await page.locator('[name="' + key + '"]').fill(value)
  await expect(page.locator('.compare')).toBeVisible()
  const invalid = await page
    .locator('html,main,.panel,.arm,.original,.result-stack,.result,.compare-bottom')
    .evaluateAll((nodes) =>
      nodes.filter((n) => n.scrollWidth > n.clientWidth + 2).map((n) => n.className),
    )
  expect(invalid).toEqual([])
})
