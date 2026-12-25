import { validateBytes } from 'gltf-validator'
import { readFileSync } from 'node:fs'
for (const id of ['heart', 'kidney', 'brain']) {
  const result = await validateBytes(readFileSync('src/models/' + id + '.glb'))
  console.log(id, result.issues.numErrors, 'errors', result.issues.numWarnings, 'warnings')
  const important = result.issues.messages.filter((m) => m.severity < 2)
  if (important.length) {
    console.error(important.slice(0, 5))
    process.exitCode = 1
  }
}
