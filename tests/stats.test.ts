import test from 'node:test'
import assert from 'node:assert/strict'
import { studies, byId, sources } from '../src/core/evidence.ts'
import { observed, dots, compare, delta, rate, checkArm } from '../src/core/stats.ts'

const obs = (events: number, total: number) => ({ events, total })
// Independent transcription checks. The expected figures are not derived at
// runtime from the code or a visual snapshot.
const reference = [
  ['SELECT', 0, 701, 8801, 569, 8803, 80, 65, -15, '8.0%', '6.5%'],
  ['SELECT', 1, 718, 8801, 1461, 8803, 82, 166, 84, '8.2%', '16.6%'],
  ['DAPA-CKD', 0, 312, 2152, 197, 2152, 145, 92, -53, '14.5%', '9.2%'],
  ['DAPA-CKD', 1, 90, 2149, 127, 2149, 42, 59, 17, '4.2%', '5.9%'],
  ['POINT', 0, 160, 2449, 121, 2432, 65, 50, -16, '6.5%', '5.0%'],
  ['POINT', 1, 10, 2449, 23, 2432, 4, 9, 5, '0.4%', '0.9%'],
] as const
for (const [id, i, a, n, b, m, x, y, change, pa, pb] of reference) {
  test(id + ' outcome ' + i + ' preserves published counts and separate denominators', () => {
    const s = byId(id),
      e = s.endpoints[i]
    assert.equal(s.id, id)
    assert.deepEqual(e.control, obs(a, n))
    assert.deepEqual(e.intervention, obs(b, m))
    assert.equal(rate(e.control), pa)
    assert.equal(rate(e.intervention), pb)
    assert.equal(dots(e.control), x)
    assert.equal(dots(e.intervention), y)
    const d = compare(e)
    assert.equal(d.rounded, Math.abs(change))
    assert.equal(d.lower, change < 0)
    assert.equal(d.independentRounding, y - x !== change)
    assert.ok(delta(e, 'en').includes(change < 0 ? 'fewer' : 'more'))
  })
}
test('A trial is an internally paired record with a traceable primary citation', () => {
  for (const s of studies) {
    const [primary, secondary] = s.endpoints
    assert.equal(primary.control.total + primary.intervention.total, s.n)
    assert.ok(secondary.control.total <= primary.control.total)
    assert.ok(secondary.intervention.total <= primary.intervention.total)
    assert.match(sources(s).doi, /^https:\/\/doi.org\/10\.1056\/NEJMoa\d{7}$/)
    assert.match(s.nct, /^NCT\d{8}$/)
    for (const e of s.endpoints) {
      if (e.hazard) {
        const [h, lo, hi] = e.hazard
        assert.ok(h > lo && h < hi && lo > 0)
      }
      assert.ok(e.definition.zh.length && e.definition.en.length)
    }
  }
  assert.equal(byId('POINT').endpoints[1].hazard?.[0], 2.32)
  assert.equal(byId('DAPA-CKD').endpoints[1].hazard, undefined)
  assert.equal(byId('SELECT').endpoints[1].hazard, undefined)
})
test('Invalid arm counts cannot pass as rates', () => {
  for (const a of [
    obs(1, 0),
    obs(2, 1),
    obs(-2, 3),
    obs(1.5, 3),
    obs(NaN, 4),
    obs(3, Infinity),
    obs(2, 1e9 + 1),
  ]) {
    assert.equal(checkArm(a), false)
    assert.throws(() => observed(a), RangeError)
    assert.throws(() => dots(a), RangeError)
    assert.throws(() => compare({ control: a, intervention: obs(0, 10) }), RangeError)
  }
})
test('Tiny and half-integer changes are rounded only once', () => {
  assert.equal(compare({ control: obs(202, 2000), intervention: obs(203, 2000) }).rounded, 1)
  assert.equal(compare({ control: obs(201, 2000), intervention: obs(200, 2000) }).rounded, 1)
  assert.equal(compare({ control: obs(0, 2000), intervention: obs(1, 2001) }).count, '<1')
  assert.equal(
    compare({ control: obs(999999999, 1e9), intervention: obs(999999998, 999999999) }).lower,
    true,
  )
  assert.ok(compare({ control: obs(1, 2), intervention: obs(200, 400) }).equal)
  assert.equal(dots(obs(0, 1)), 0)
  assert.equal(dots(obs(1, 1)), 1000)
})
test('Exhaustive small ratios are symmetric when arms are swapped', () => {
  for (let n = 1; n <= 64; n++)
    for (let m = 1; m <= 32; m++)
      for (let i = 0; i <= n; i++) {
        const a = obs(i, n),
          b = obs(m - 1, m)
        const f = compare({ control: a, intervention: b }),
          r = compare({ control: b, intervention: a })
        assert.equal(f.gap + r.gap, 0)
        assert.equal(f.rounded, r.rounded)
        assert.ok(f.rounded >= 0 && f.rounded <= 1000)
      }
})
