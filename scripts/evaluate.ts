import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { examples } from '../evaluation/claims.ts'
import { byId } from '../src/core/evidence.ts'
import { audit, type Status } from '../src/check/audit.ts'
import { suggestTopic } from '../src/check/retrieve.ts'

const external = process.argv[2]
const labels: Status[] = ['aligned', 'conflict', 'review']
const fixtures = examples.map(([study, index, category, expected, claim], i) => ({
  id: 'ML-' + String(i + 1).padStart(3, '0'),
  study,
  index,
  category,
  expected,
  claim,
}))
const inputs = fixtures.map(({ id, study, index, claim }) => {
  const { endpoints, control, intervention, period, population } = byId(study)
  return { id, study, claim, endpoint: endpoints[index], control, intervention, period, population }
})
mkdirSync('artifacts', { recursive: true })
writeFileSync('artifacts/inputs.json', JSON.stringify(inputs, null, 2))
const imported: unknown = external ? JSON.parse(readFileSync(external, 'utf8')) : undefined
if (external && (!Array.isArray(imported) || imported.length !== examples.length))
  throw new Error('Expected one {id,status} per example')
const results = fixtures.map((f) => {
  const s = byId(f.study)
  const result = audit(f.claim, s, f.index)
  const matches = Array.isArray(imported) ? imported.filter((p) => p?.id === f.id) : null
  if (matches && (matches.length !== 1 || !labels.includes(matches[0].status)))
    throw new Error('Missing, duplicate or invalid result for ' + f.id)
  const status: Status = matches ? matches[0].status : result.status
  return { ...f, status, reason: matches ? 'external' : result.reason }
})
const table = labels.map((reference) => ({
  reference,
  ...Object.fromEntries(
    labels.map((guess) => [
      guess,
      results.filter((r) => r.expected === reference && r.status === guess).length,
    ]),
  ),
}))
const failed = results.filter((row) => row.status !== row.expected)
const needsReview = results.filter((r) => r.expected !== 'aligned')
const missed = needsReview.filter((r) => r.status === 'aligned').length
const tf = fixtures.filter((r) => r.category === 'endpoint')
const endpointVeto = tf.filter((r) => {
  const hint = suggestTopic(r.claim)
  return hint && (hint.study.id !== r.study || hint.index !== r.index || hint.ambiguous)
}).length
console.log('Development checks. Rows are reference labels, columns are predictions.')
console.table(table)
console.log('Exact matches:', fixtures.length - failed.length, '/', fixtures.length)
console.log('False passes:', missed, '/', needsReview.length)
if (!external)
  console.log(
    'Endpoint review cases flagged by lexical retrieval alone:',
    endpointVeto,
    '/',
    tf.length,
  )
for (const row of failed)
  console.log(row.id, row.claim, 'expected', row.expected, 'got', row.status, row.reason)
writeFileSync(
  external ? 'artifacts/external.json' : 'artifacts/results.json',
  JSON.stringify({ table, failed, results }, null, 2),
)
if (!external && failed.length) process.exitCode = 1
