import test from 'node:test'
import assert from 'node:assert/strict'
import { extractCounts, maxExcerpt } from '../src/core/extract.ts'

test('Finds explicit counts without assuming order, including Chinese total-first forms', () => {
  const rows = extractCounts(
    '干预组，８，８０３ 名患者中有 ５６９ 人（６．５％）。对照组 701 of 8,801 participants (8.0%). 第三组 24/100，另有 0 out of 20 people (0%).',
  )
  assert.deepEqual(
    rows.map((r) => [r.events, r.total, r.percent, r.issue]),
    [
      [569, 8803, '6.5', undefined],
      [701, 8801, '8.0', undefined],
      [24, 100, undefined, undefined],
      [0, 20, '0', undefined],
    ],
  )
  assert.ok(rows[0].before.includes('干预组'))
  assert.ok(rows[1].raw.includes('8,801'))
  const article = extractCounts('569 of the 8803 patients (6.5%)')
  assert.deepEqual(
    article.map((r) => [r.events, r.total, r.percent, r.issue]),
    [[569, 8803, '6.5', undefined]],
  )
})
test('Reported precision determines whether a percentage is compatible', () => {
  for (const phrase of [
    '1/8 (12.5%)',
    '1/8 (12%)',
    '1/8 [13%]',
    '12/200 (6.0000%)',
    '18/200，9.0%',
    '0/20 (0%)',
    '1/1000 (0%)',
  ]) {
    const rows = extractCounts(phrase)
    assert.equal(rows.length, 1, phrase)
    assert.ok(rows[0].percent, phrase)
    assert.equal(rows[0].issue, undefined, phrase)
  }
  for (const phrase of [
    '1/8 (12.0%)',
    '18/200（9.1%）',
    '12/200 (60%)',
    '０／１０（１％）',
    '91/100 (110%)',
  ]) {
    assert.equal(extractCounts(phrase)[0]?.issue, 'percent', phrase)
  }
})
test('Rejects malformed counts, rates, dates, and unsupported units', () => {
  for (const value of [
    '2023/05/08',
    '12/2023',
    '13/0',
    '-1/15',
    '1,20/500',
    '12/3',
    '1/1,000,000,001',
    '12/100 person-years',
    '12/100 patient-years',
    '23/100人年',
    '12/250次',
    '120/85 mmHg',
    '0.6/100',
    '57/69.4',
    '１２／４００ 人次',
    '12/50 per year',
    '1/200 mg',
  ]) {
    assert.equal(extractCounts(value).filter((r) => !r.issue).length, 0, value)
  }
  assert.equal(extractCounts('HR 0.80, 6.5% vs 8.0%.').length, 0)
  assert.throws(() => extractCounts('A'.repeat(maxExcerpt + 1)), RangeError)
})
test('Multiple mentions remain distinct and no uncertain percentage creates an estimated count', () => {
  const rows = extractCounts('甲组 5/200，乙组 5/200，丙组 2.5%。')
  assert.equal(rows.length, 2)
  assert.notEqual(rows[0].before, rows[1].before)
  assert.equal(extractCounts('A 6.5%, B 7.6%, 5,000 participants per arm.').length, 0)
})
