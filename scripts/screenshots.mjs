import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Capture the actual distributable in an offline browser, without fixture
// overrides, remote images, promotional overlays or screenshot editing.
const target = pathToFileURL(resolve('dist/MilleLens.html')).href
const dir = 'docs/images/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const context = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    deviceScaleFactor: 1.25,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const open = async (route, width = 1400, height = 1010) => {
    await page.setViewportSize({ width, height })
    await page.goto(target + '#' + route)
    await page.waitForFunction(
      (route) => document.querySelector('main')?.dataset.page === route,
      route.split('/')[0],
    )
    if (route.startsWith('read')) await page.waitForSelector('.atlas-image')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images).map((image) => image.decode()))
      window.scrollTo(0, 0)
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
  }
  const save = async (name) => {
    await page.screenshot({
      path: dir + name + '.png',
      animations: 'disabled',
      fullPage: ['check'].includes(name),
    })
    console.log(name)
  }
  await open('read/SELECT/primary/zh', 1400, 955)
  await save('study')
  await page.locator('.atlas-expand').click()
  await page.locator('.plate-viewport img').waitFor()
  await page.evaluate(async () => {
    await document.querySelector('.plate-viewport img').decode()
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  })
  await save('atlas')
  await page.keyboard.press('Escape')
  await page.locator('.present-btn').click()
  await page.locator('.talk-menu button').last().click()
  await save('present')
  await page.keyboard.press('Escape')
  await page.locator('.hero-actions .primary').click()
  await page.locator('.hr-estimate').waitFor()
  await save('evidence')
  await page.keyboard.press('Escape')
  await open('library/SELECT/primary/zh', 1360, 947)
  await save('library')
  await open('check/SELECT/primary/zh', 1360, 910)
  await save('check')
  await open('compose/SELECT/primary/zh', 1300, 865)
  await page.locator('.entry .btn.muted').click()
  await page.getByText('试用虚构示例').click()
  await page.getByRole('button', { name: 'B 干预组' }).first().click()
  await page.getByRole('button', { name: 'A 对照组' }).last().click()
  await save('extract')
  await page.keyboard.press('Escape')
  await open('read/POINT/primary/en', 1430, 1010)
  await save('study-en')
  await open('read/DAPA-CKD/safety/zh', 390, 844)
  await save('mobile')
  await page.locator('header.top .btn.ink').click()
  const image = page.locator('.generated-card')
  await image.waitFor()
  const data = (await image.getAttribute('src')).split(',')[1]
  await writeFile(dir + 'card.png', Buffer.from(data, 'base64'))
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
