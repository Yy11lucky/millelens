import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

// The ordinary build uses HTTP and lazy chunks. Build a second application
// as one document for file:// and offline teaching demonstrations.
const { output } = await build({
  build: {
    target: 'es2022',
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    modulePreload: false,
    cssCodeSplit: false,
    write: false,
    emptyOutDir: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.filter((file) => file.type === 'chunk')
if (js.length !== 1) throw Error('Expected a single JS chunk for the offline edition')
const html = output.find((file) => file.fileName === 'index.html').source.toString()
const css = output.find((file) => file.fileName.endsWith('.css')).source.toString()
const pkg = JSON.parse(await readFile('package.json', 'utf8'))
let notices = await readFile('LICENSE', 'utf8')
const libraries = [...Object.keys(pkg.dependencies), 'scheduler']
for (const lib of libraries) {
  const path = 'node_modules/' + lib + '/'
  const { version } = JSON.parse(await readFile(path + 'package.json', 'utf8'))
  const license = await readFile(
    path + (lib === 'meshoptimizer' ? 'LICENSE.md' : 'LICENSE'),
    'utf8',
  )
  notices += '\n\n' + lib + ' ' + version + '\n\n' + license
}
notices +=
  '\n\nMilleLens Han · subset of Noto Sans SC 2.004\n\n' +
  (await readFile('licenses/NOTO-SANS-SC-OFL.txt', 'utf8'))
const sanitized = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const logo = (await readFile('src/mark.svg')).toString('base64')
const standalone = html
  .replace(/href="\.\/assets\/mark-[^"]+\.svg"/, 'href="data:image/svg+xml;base64,' + logo + '"')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/g, () => '<style>' + css + '</style>')
  .replace(
    /<script[^>]+type="module"[^>]*><\/script>/,
    () => '<script type="module">' + js[0].code.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace('</body>', () => '<pre id="open-source-licenses" hidden>' + sanitized + '</pre></body>')
if (
  !standalone.includes('data:font/') ||
  !standalone.includes('data:image/webp;base64') ||
  /\b(?:href|src)="\.\//.test(standalone) ||
  standalone.length < 1500000
)
  throw Error('Unbundled assets')
await writeFile('dist/MilleLens.html', standalone)
await writeFile('dist/THIRD_PARTY.txt', notices)
console.log(
  'Standalone edition: dist/MilleLens.html (' +
    Math.round(Buffer.byteLength(standalone) / 1024) +
    ' KiB)',
)
