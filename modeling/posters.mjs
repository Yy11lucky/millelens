import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'
const server = await createServer({ server: { port: 0, strictPort: false, host: '127.0.0.1' } })
await server.listen()
let browser
try {
  browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 760, height: 760 } })
  page.on('pageerror', (e) => console.error(e))
  for (const id of ['heart', 'kidney', 'brain']) {
    await page.goto(server.resolvedUrls.local[0] + 'modeling/studio.html?id=' + id + '&transparent')
    await page.waitForSelector('body[data-ready="1"]')
    const image = await page.screenshot({ omitBackground: true })
    const webp = await page.evaluate(async (bytes) => {
      const bmp = await createImageBitmap(
        await (await fetch('data:image/png;base64,' + bytes)).blob(),
      )
      const buffer = document.createElement('canvas')
      buffer.width = buffer.height = 760
      buffer.getContext('2d').drawImage(bmp, 0, 0)
      return buffer.toDataURL('image/webp', 0.94).split(',')[1]
    }, image.toString('base64'))
    writeFileSync('src/models/' + id + '.webp', Buffer.from(webp, 'base64'))
    console.log(id, 'poster created')
  }
} finally {
  await browser?.close()
  await server.close()
}
