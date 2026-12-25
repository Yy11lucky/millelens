import test from 'node:test'
import assert from 'node:assert/strict'
import { fromStudy, getArm, importDraft, parseNumber, validLabels } from '../src/core/custom.ts'
import { studies } from '../src/core/evidence.ts'
test('Read numbers without silently clipping units, percentages or decimal places', () => {
  for (const x of [
    '0.8',
    '-1',
    '20%',
    'a',
    '1,00',
    '1 e4',
    '',
    ',002',
    '1.5',
    '+2',
    '1 00',
    '1,2,3',
    '1e5',
  ])
    assert.ok(Number.isNaN(parseNumber(x)), x)
  assert.equal(parseNumber(' １，２００ '), 1200)
  assert.equal(parseNumber('1,000,000'), 1e6)
  assert.equal(parseNumber('0'), 0)
})
test('Loading a study keeps its outcome-specific population', () => {
  for (const s of studies)
    for (const [i, e] of s.endpoints.entries())
      for (const l of ['en', 'zh'] as const) {
        const fields = fromStudy(s, i, l)
        assert.deepEqual(getArm(fields, 'a'), e.control)
        assert.deepEqual(getArm(fields, 'b'), e.intervention)
        assert.ok(validLabels(fields))
        assert.deepEqual(
          importDraft(JSON.stringify({ format: 'millelens-counts-v1', fields })),
          fields,
        )
      }
})
test('Unsupported files and ambiguous labels are not applied', () => {
  const good = fromStudy(studies[0], 0, 'zh')
  for (const fields of [
    { ...good, be: '-5' },
    { ...good, ae: '9000' },
    { ...good, a: good.b },
    { ...good, a: '   ' },
    { ...good, period: '\u202eabc' },
    null,
    {},
    [],
  ]) {
    assert.throws(() => importDraft(JSON.stringify({ format: 'millelens-counts-v1', fields })))
  }
  assert.throws(() => importDraft('not JSON'))
  assert.throws(() => importDraft(JSON.stringify({ fields: good })))
  assert.equal(validLabels({ ...good, a: 'a', b: 'Ａ' }), false)
})
