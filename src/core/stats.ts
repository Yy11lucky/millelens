import type { Arm, Endpoint, Lang, Study } from './evidence.ts'

export const fmt = (n: number) => n.toLocaleString('en-US')
export const fraction = (a: Arm) => fmt(a.events) + ' / ' + fmt(a.total)
export function checkArm(a: Arm) {
  return (
    Number.isSafeInteger(a.total) &&
    a.total > 0 &&
    a.total <= 1e9 &&
    Number.isSafeInteger(a.events) &&
    a.events >= 0 &&
    a.events <= a.total
  )
}
export function observed(a: Arm) {
  if (!checkArm(a)) throw RangeError('Invalid observation count')
  return a.events / a.total
}
function nearest(n: bigint, d: bigint) {
  return Number((2n * n + d) / (2n * d))
}
export function dots(arm: Arm) {
  if (!checkArm(arm)) throw RangeError('Invalid observation count')
  return nearest(BigInt(arm.events) * 1000n, BigInt(arm.total))
}
export const rate = (arm: Arm) => (dots(arm) / 10).toFixed(1) + '%'

/** Counts are participant counts. Do not derive them from the hazard ratio,
 * rounded percentages, annualized rates or a Kaplan–Meier estimate. */
export function compare(e: Pick<Endpoint, 'control' | 'intervention'>) {
  const a = e.control,
    b = e.intervention
  if (!checkArm(a) || !checkArm(b)) throw RangeError('Invalid observation count')
  // Subtract before rounding. Integer arithmetic protects half-person boundaries
  // and large, almost equal ratios entered in the custom comparison.
  const numerator =
    (BigInt(b.events) * BigInt(a.total) - BigInt(a.events) * BigInt(b.total)) * 1000n
  const denominator = BigInt(b.total) * BigInt(a.total)
  const gap = Number(numerator) / Number(denominator)
  const abs = Math.abs(gap)
  const rounded = nearest(numerator < 0n ? -numerator : numerator, denominator)
  const count = abs > 0 && rounded === 0 ? '<1' : String(rounded)
  return {
    gap,
    count,
    rounded,
    lower: gap < 0,
    equal: gap === 0,
    independentRounding: Math.abs(dots(e.control) - dots(e.intervention)) !== rounded,
  }
}
export function delta(e: Endpoint, lang: Lang) {
  const { lower, count, equal } = compare(e)
  if (equal) return lang === 'zh' ? '观察比例相同' : 'Same proportion'
  return lang === 'zh'
    ? '每千人约' + (lower ? '少 ' : '多 ') + count + ' 人'
    : 'About ' + count + (lower ? ' fewer' : ' more') + ' per 1,000'
}
export function summary(s: Study, index: number, l: Lang) {
  const e = s.endpoints[index]
  const a = dots(e.control),
    b = dots(e.intervention)
  return l === 'zh'
    ? s.period.zh +
        '。以“' +
        e.name.zh +
        '”为例，每 1,000 人中，' +
        s.control.zh +
        '组约有 ' +
        a +
        ' 人，' +
        s.intervention.zh +
        '组约有 ' +
        b +
        ' 人。'
    : s.period.en +
        '. Per 1,000, about ' +
        a +
        ' in the ' +
        s.control.en +
        ' group and ' +
        b +
        ' in the ' +
        s.intervention.en +
        ' group experienced the outcome (' +
        e.name.en.toLowerCase() +
        ').'
}
