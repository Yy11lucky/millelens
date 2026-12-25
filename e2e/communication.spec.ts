import { expect, test } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('The complementary frame updates numerators, percentages and selected marks together', async ({
  page,
}) => {
  await page.goto('/#read/SELECT/primary/zh')
  const chart = page.locator('.compare')
  await expect(chart.locator('.amount b')).toHaveText(['8.0%', '6.5%'])
  await chart.getByRole('button', { name: '未发生', exact: true }).click()
  await expect(chart.locator('.amount strong')).toHaveText(['920', '935'])
  await expect(chart.locator('.amount b')).toHaveText(['92.0%', '93.5%'])
  await expect(chart.locator('.original strong')).toHaveText(['8,100 / 8,801', '8,234 / 8,803'])
  await expect(chart.locator('.rounding')).toContainText('随访')
  await expect(chart.locator('.array').first()).toHaveAttribute('data-active', '920')
  await chart.getByRole('button', { name: '发生', exact: true }).click()
  await expect(chart.locator('.original strong')).toHaveText(['701 / 8,801', '569 / 8,803'])
})

test('Presentation steps start at the primary outcome and preserve the underlying page', async ({
  page,
}) => {
  await page.goto('/#read/POINT/safety/en')
  const button = page.getByRole('button', { name: 'Present', exact: true })
  await button.click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.locator('.slide-intro h2')).toHaveText('Major ischemic events')
  await expect(sheet.locator('.talk-gap')).toContainText('16 fewer')
  await sheet.getByText('No events', { exact: true }).click()
  await page.keyboard.press('ArrowRight')
  await expect(sheet.locator('.slide-intro h2')).toHaveText('Major hemorrhage')
  await expect(sheet.locator('.amount strong')).toHaveText(['4', '9'])
  await sheet.locator('.next-step').click()
  await expect(sheet.locator('.talk-row strong')).toHaveText([
    'About 16 fewer per 1,000',
    'About 5 more per 1,000',
  ])
  await page.keyboard.press('Home')
  await expect(sheet.locator('.theatre')).toHaveAttribute('data-slide', '0')
  await page.keyboard.press('ArrowRight')
  await expect(sheet.locator('.talk-menu button').nth(1)).toHaveAttribute('aria-current', 'step')
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(page.locator('h1')).toContainText('Major hemorrhage')
  await expect(button).toBeFocused()
  await expect(page).toHaveURL(/#read\/POINT\/safety\/en$/)
})

test('Claim results show signed quantities and do not invent a reference for a review', async ({
  page,
}) => {
  await page.goto('/#check/SELECT/primary/zh')
  const pair = page.locator('.claim-pair b')
  await expect(pair).toHaveText(['−20', '−1.50'])
  const text = page.locator('.audit-input textarea')
  await text.fill('干预组每千人约多 15 人。')
  await text.press('Control+Enter')
  await expect(pair).toHaveText(['+15', '−15.01'])
  await expect(page.locator('.verdict-head')).toContainText('冲突')
  await text.fill('主要心血管事件 HR 为 0.80')
  await text.press('Control+Enter')
  await expect(pair).toHaveText(['0.80', '0.80'])
  await text.fill('每千人约少 15 人死亡。')
  await text.press('Control+Enter')
  await expect(page.locator('.verdict-head')).toContainText('人工复核')
  await expect(pair).toHaveCount(0)
})

test('Only published hazard ratios have a confidence interval on the log axis', async ({
  page,
}) => {
  for (const [study, ep, hr] of [
    ['SELECT', 'primary', 0.8],
    ['POINT', 'safety', 2.32],
    ['DAPA-CKD', 'safety', null],
  ] as const) {
    await page.goto('/#read/' + study + '/' + ep + '/zh')
    await expect(page.locator('.study-select')).toContainText(study)
    await page.locator('.hero-actions .primary').click()
    const dialog = page.locator('dialog')
    await expect(dialog.locator('.math-total')).toBeVisible()
    await expect(dialog.locator('.hr-panel')).toHaveCount(hr ? 1 : 0)
    if (hr) {
      await expect(dialog.locator('.hr-panel')).toContainText(hr.toFixed(2))
      const center = async (selector: string) => {
        const b = await dialog.locator(selector).boundingBox()
        return b!.x + b!.width / 2
      }
      const mid = await center('.hr-null')
      const estimate = await center('.hr-estimate')
      const range = await dialog.locator('.hr-interval').boundingBox()
      expect(estimate).toBeGreaterThan(range!.x)
      expect(estimate).toBeLessThan(range!.x + range!.width)
      expect(estimate > mid).toBe(hr > 1)
    }
    await page.keyboard.press('Escape')
  }
})

test('Presentation, evidence and study card fit on a small phone and pass automated checks', async ({
  page,
}) => {
  test.setTimeout(75000)
  await page.setViewportSize({ width: 320, height: 710 })
  await page.goto('/#read/POINT/safety/en')
  for (const entry of [
    '.present-btn',
    '.atlas-expand',
    '.hero-actions .primary',
    'header .btn.ink',
  ]) {
    await page.locator(entry).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    if (entry.includes('ink')) await dialog.locator('.generated-card').waitFor()
    for (let i = 0; i < (entry.includes('present') ? 3 : 1); i++) {
      if (i > 0) await page.keyboard.press('ArrowRight')
      if (entry.includes('present'))
        await expect(dialog.locator('.theatre')).toHaveAttribute('data-slide', String(i))
      const overflow = await dialog
        .locator(
          '.panel, .sheet-body,.talk-controls,.slide-scroll,.math-box,.dialog-box,.discussion,.talk-bar,.groups',
        )
        .evaluateAll((nodes) =>
          nodes.filter((el) => el.scrollWidth > el.clientWidth + 2).map((el) => el.className),
        )
      expect.soft(overflow, entry + ' ' + i).toEqual([])
    }
    const { violations } = await new AxeBuilder({ page })
      .include('dialog[open]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
        entry,
      )
      .toEqual([])
    await page.keyboard.press('Escape')
  }
})
test('Anatomy plates keep fine detail offline, zoom to regions, pan and restore focus', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await expect(page.locator('.atlas-image')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  for (const trial of ['SELECT', 'DAPA-CKD', 'POINT']) {
    await page.goto('/#read/' + trial + '/primary/zh')
    await expect(page.locator('.study-select')).toContainText(trial)
    await page.locator('.atlas-expand').click()
    const viewer = page.locator('.plate-viewport')
    const img = viewer.locator('img')
    await expect(img).toBeVisible()
    await img.evaluate((el: HTMLImageElement) => el.decode())
    expect(
      await img.evaluate((el: HTMLImageElement) => Math.min(el.naturalWidth, el.naturalHeight)),
    ).toBeGreaterThanOrEqual(1200)
    const zones = page.locator('.view-zones button')
    for (let i = 1; i <= 3; i++) {
      await zones.nth(i).click()
      await expect(zones.nth(i)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.plate-zoom output')).toHaveText(/2\d\d%/)
    }
    await viewer.focus()
    await viewer.press('Home')
    await expect(page.locator('.plate-zoom output')).toHaveText('100%')
    await page.locator('.zoom-atlas-in').click()
    await expect(page.locator('.plate-zoom output')).toHaveText('145%')
    await viewer.press('=')
    await viewer.press('=')
    const before = await img.boundingBox()
    await viewer.press('ArrowRight')
    await expect.poll(async () => (await img.boundingBox())!.x).toBeLessThan(before!.x)
    await page.keyboard.press('Escape')
    await expect(page.locator('.atlas-expand')).toBeFocused()
  }
  await context.setOffline(true)
  await page.locator('.atlas-expand').click()
  await expect(page.locator('dialog .atlas-image')).toBeVisible()
  await expect(page.locator('.plate-instructions a')).toHaveAttribute('href', /^https:\/\//)
})
