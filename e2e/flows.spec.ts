import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
const offline = pathToFileURL(resolve('dist/MilleLens.html')).href
const listen = (p: Page) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 180))
  })
  return errors
}

test('A single local file works offline, in both languages, including the 3D studio', async ({
  page,
  context,
}) => {
  const errors = listen(page)
  const hits: string[] = []
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) hits.push(req.url())
  })
  await context.setOffline(true)
  await page.goto(offline)
  await expect(page.locator('.atlas-image')).toBeVisible()
  await page.locator('.to-model').click()
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'ready')
  await page.locator('canvas').focus()
  await page.keyboard.press('ArrowUp')
  await page.getByRole('button', { name: '等高线' }).click()
  await expect(page.getByRole('button', { name: '等高线' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '重置模型' }).click()
  await expect(page.getByRole('button', { name: '等高线' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.getByRole('button', { name: '放大模型' }).click()
  await expect(page.locator('dialog canvas')).toHaveAttribute('data-state', 'ready')
  await page.getByRole('button', { name: '放大', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(page.locator('.difference')).toContainText('15')
  await page.locator('nav button').nth(2).click()
  await expect(page.getByRole('heading', { name: 'Evidence library' })).toBeVisible()
  await page.getByRole('button', { name: 'Explore POINT' }).click()
  await expect(page.locator('.atlas-image')).toBeVisible()
  await page.locator('.to-model').click()
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'ready')
  await page.getByRole('button', { name: 'Study card' }).click()
  await expect(page.locator('.generated-card')).toBeVisible()
  expect(hits).toEqual([])
  expect(errors).toEqual([])
})

test('Two frames, two endpoints, trial switch and source provenance', async ({ page }) => {
  const errors = listen(page)
  await page.goto('/')
  const counts = async () =>
    page
      .locator('.array')
      .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-active'))))
  expect(await counts()).toEqual([80, 65])
  await page.getByRole('button', { name: '未发生', exact: true }).click()
  expect(await counts()).toEqual([920, 935])
  await page.getByRole('button', { name: '发生', exact: true }).click()
  await page.locator('.end-choice').last().click()
  expect(await counts()).toEqual([82, 166])
  await page.locator('.study-select').click()
  await page.locator('.select-list button').filter({ hasText: 'DAPA-CKD' }).click()
  await expect(page.locator('h1')).toContainText('肾脏')
  await page.locator('.end-choice').last().click()
  expect(await counts()).toEqual([42, 59])
  await page.getByRole('button', { name: '计算过程' }).click()
  await expect(page.locator('.math-total')).toContainText('2149')
  await expect(page.locator('dialog .sources a').first()).toHaveAttribute(
    'href',
    'https://doi.org/10.1056/NEJMoa2024816',
  )
  await expect(page.locator('dialog')).not.toContainText('HR 0.61')
  await page.keyboard.press('Escape')
  await page.goBack()
  await expect(page.locator('h1')).toContainText('肾脏')
  expect(errors).toEqual([])
})

test('Teach-back can generate, download and print a two-outcome card without private notes', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: '复述练习' }).click()
  await page.locator('#retell').fill('private-note-7841')
  await page.getByRole('button', { name: '对照讲解要点' }).click()
  await page.getByRole('checkbox').first().check()
  await page.locator('#next').selectOption('2')
  await page.getByRole('button', { name: '把问题放到沟通卡上' }).click()
  const img = page.locator('.generated-card')
  await expect(img).toBeVisible()
  await expect(img).toHaveAttribute('alt', /还有哪些选择/)
  await expect(img).toHaveAttribute('alt', /永久停药/)
  await expect(img).not.toHaveAttribute('alt', /private-note/)
  expect(
    await img.evaluate((node: HTMLImageElement) => [node.naturalWidth, node.naturalHeight]),
  ).toEqual([1440, 2060])
  const evt = page.waitForEvent('download')
  await page.locator('.card-actions a').click()
  const file = await evt
  expect(file.suggestedFilename()).toBe('MilleLens-SELECT-zh.png')
  const bytes = await readFile(await file.path())
  expect(bytes[0]).toBe(137)
  expect(bytes.length).toBeGreaterThan(50000)
  expect(
    await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage)),
  ).not.toContain('private-note')
  const doc = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  expect(doc.match(/\/Type\s*\/Page\b/g)?.length).toBe(1)
  expect(doc).toContain('/Image')
})

test('Claim lab distinguishes incorrect units, matched counts and abstention', async ({ page }) => {
  await page.goto('/#check/SELECT/primary/zh')
  await expect(page.locator('.verdict-head')).toContainText('数值或方向冲突')
  await page.locator('.example').nth(1).click()
  await expect(page.locator('.verdict-head')).toContainText('数字吻合')
  await page.locator('.example').nth(2).click()
  await expect(page.locator('.verdict-head')).toContainText('需要人工复核')
  const input = page.locator('.audit-input textarea')
  await input.fill('主要心血管事件 HR 为 0.88')
  await expect(page.locator('.verdict-head')).toHaveCount(0)
  await page.locator('.audit-input button.primary').click()
  await expect(page.locator('.verdict-head')).toContainText('0.80')
  await page.locator('#endpoint').selectOption('1')
  await expect(page.locator('.choose-endpoint select')).toHaveValue('1')
  await expect(input).toHaveValue('主要心血管事件 HR 为 0.88')
  await expect(page.locator('.verdict-head')).toHaveCount(0)
  await page.locator('.audit-input button.primary').click()
  await expect(page.locator('.verdict-head')).toContainText('人工复核')
})

test('Custom entries reject impossible totals and can round-trip a JSON draft', async ({
  page,
}) => {
  await page.goto('/#compose/DAPA-CKD/safety/zh')
  await expect(page.locator('[name="bn"]')).toHaveValue('2149')
  await page.locator('[name="ae"]').fill('5000')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.compare')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '保存草稿' })).toBeDisabled()
  await page.locator('[name="ae"]').fill('９０')
  await expect(page.locator('.result strong')).toContainText('多 17.22')
  await page.getByRole('button', { name: '交换两组' }).click()
  await expect(page.locator('.result strong')).toContainText('少 17.22')
  const evt = page.waitForEvent('download')
  await page.getByRole('button', { name: '保存草稿' }).click()
  const draft = await (await evt).path()
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await expect(page.locator('.compare')).toHaveCount(0)
  const file = page.locator('input[type=file]')
  await file.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('alert')).toBeVisible()
  await file.setInputFiles(draft)
  await expect(page.getByRole('status')).toHaveText('已导入本地草稿。')
  await expect(page.locator('[name="be"]')).toHaveValue('９０')
})
test('Search, empty results and no-WebGL fallback still work', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/#library/SELECT/primary/en')
  const search = page.locator('.search input')
  await search.fill('32970396')
  await expect(page.locator('.book')).toHaveCount(1)
  await search.fill('unlisted')
  await expect(page.locator('.book')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all' }).click()
  await page.getByRole('button', { name: 'Explore POINT' }).click()
  await expect(page.locator('.atlas-image')).toBeVisible()
  await page.locator('.to-model').click()
  await expect(page.locator('canvas')).toHaveAttribute('data-state', 'still')
  await expect(page.locator('.poster')).toBeVisible()
  await expect(page.locator('.difference')).toContainText('16')
  await expect(page.locator('.rounding')).toContainText('one')
})

test('The four claim examples follow each of six outcomes in two languages', async ({ page }) => {
  for (const id of ['SELECT', 'DAPA-CKD', 'POINT'])
    for (const ep of ['primary', 'safety'])
      for (const lang of ['zh', 'en']) {
        await page.goto('/#check/' + id + '/' + ep + '/' + lang)
        await expect(page.locator('html')).toHaveAttribute('lang', lang === 'zh' ? 'zh-CN' : 'en')
        await expect(page.locator('.study-select')).toContainText(id)
        await expect(page.locator('#endpoint')).toHaveValue(ep === 'primary' ? '0' : '1')
        const expected = ['conflict', 'aligned', 'review', 'review']
        for (const [i, verdict] of expected.entries()) {
          await page.locator('.example-row button').nth(i).click()
          await expect(page.locator('.verdict-head'), [id, ep, lang, i].join('/')).toHaveClass(
            'verdict-head ' + verdict,
          )
        }
      }
})
