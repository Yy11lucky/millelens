import type { Arm } from './evidence.ts'
import { checkArm } from './stats.ts'
import { parseNumber } from './custom.ts'

export interface Candidate extends Arm {
  before: string
  raw: string
  after: string
  percent?: string
  issue?: 'count' | 'percent' | 'rate' | 'date'
}
export const maxExcerpt = 3000

// Only literal, unambiguous count forms are parsed. Context is retained
// so that the reader, not an ordering heuristic, can choose the two arms.
const number = String.raw`\d[\d,]*\d|\d`
const countPattern = new RegExp(
  [
    String.raw`(?<![.\d+\-\/])(?<!\d,)`,
    '(?:(' +
      number +
      ')' +
      String.raw`(?:\s*\/\s*|\s+(?:out\s+)?of\s+(?:the\s+)?)` +
      '(' +
      number +
      ')',
    '|(' +
      number +
      ')' +
      String.raw`\s*(?:人|例|名)(?:患者|受试者|参与者)?\s*中(?:有)?\s*` +
      '(' +
      number +
      '))',
    String.raw`(?!\d|[.,]\d)`,
    String.raw`(?:\s*(?:participants?|patients?|subjects?|people|人|例|名患者))?`,
    String.raw`(?:\s*[,，]?\s*[(\[]?\s*(?:占\s*)?(\d+(?:\.\d+)?)\s*%\s*[)\]]?)?`,
  ].join(''),
  'gi',
)

// Compare to the stated precision exactly. At a rounding tie, accept either
// neighbor. This flags discrepancies, without guessing why numbers differ.
function compatible(arm: Arm, reported: string) {
  if (reported.length > 14 || Number(reported) > 100) return false
  const scale = 10n ** BigInt(reported.split('.')[1]?.length ?? 0)
  const diff =
    100n * BigInt(arm.events) * scale - BigInt(reported.replace('.', '')) * BigInt(arm.total)
  return 2n * (diff < 0n ? -diff : diff) <= BigInt(arm.total)
}

export function extractCounts(source: string): Candidate[] {
  if (source.length > maxExcerpt) throw RangeError('Excerpt too long')
  const text = source
    .normalize('NFKC')
    .replace(/(?<=\d),(?=\d{1,3}(?:\.\d+)?\s*%)/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
  const found: Candidate[] = []
  for (const m of text.matchAll(countPattern)) {
    const [raw, numerator, denominator, reversedTotal, reversedCount, percent] = m
    const start = m.index,
      end = start + raw.length
    const events = parseNumber(numerator ?? reversedCount)
    const total = parseNumber(denominator ?? reversedTotal)
    const row: Candidate = {
      events,
      total,
      raw,
      percent,
      before: (start > 32 ? '…' : '') + text.slice(Math.max(0, start - 32), start),
      after: text.slice(end, end + 24) + (end + 24 < text.length ? '…' : ''),
    }
    if (
      /^\s*\/\s*\d/.test(row.after) ||
      /\d\s*\/\s*$/.test(row.before) ||
      (/^\s*(?:日期|date|on|in)\s*[:：]?\s*$/i.test(row.before.trim()) && raw.includes('/')) ||
      (raw.includes('/') && total >= 1900 && total <= 2100 && events <= 12 && !percent)
    )
      row.issue = 'date'
    else if (
      /^\s*(?:(?:per|each)\s+)?(?:patient|participant|person|people|subject)?[–‐‑ -]*(?:years?|months?|days?|weeks?|yrs?|年|月|天|周|人[年日月天]|人次|例次|次|mg|mL|kg|hours?|小时|mmHg|mmol|%)/i.test(
        row.after,
      ) ||
      /(?:\d\s*[\/.]|[−–+-])\s*$/.test(row.before) ||
      /^\s*(?:[−–-]\s*\d|\/)/.test(row.after)
    )
      row.issue = 'rate'
    else if (!checkArm(row)) row.issue = 'count'
    else if (percent !== undefined && !compatible(row, percent)) row.issue = 'percent'
    found.push(row)
  }
  return found
}
