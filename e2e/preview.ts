import { preview } from 'vite'
import type { FullConfig } from '@playwright/test'

// Keep Vite in the test process. Shutdown must also work on Windows when
// external process-tree management is unavailable.
export default async function startPreview(config: FullConfig) {
  const base = new URL(config.projects[0].use.baseURL!)
  const server = await preview({
    configFile: false,
    build: { outDir: 'dist' },
    preview: { host: base.hostname, port: Number(base.port), strictPort: true },
  })
  return async () => {
    await server.close()
  }
}
