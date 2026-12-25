import { checkArm } from './stats.ts'
import type { Arm, Study, Lang } from './evidence.ts'
export const emptyForm = { outcome: '', period: '', a: '', b: '', an: '', bn: '', ae: '', be: '' }
export type Counts = typeof emptyForm
export function fromStudy(s: Study, index: number, lang: Lang): Counts {
  const e = s.endpoints[index]
  return {
    outcome: e.name[lang],
    period: s.period[lang],
    a: s.control[lang],
    b: s.intervention[lang],
    an: String(e.control.total),
    ae: String(e.control.events),
    bn: String(e.intervention.total),
    be: String(e.intervention.events),
  }
}
export function parseNumber(input: string) {
  const s = input.normalize('NFKC').trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s)) return NaN
  return Number(s.replaceAll(',', ''))
}
export function getArm(form: Counts, id: 'a' | 'b'): Arm | undefined {
  const a = {
    events: parseNumber(form[id === 'a' ? 'ae' : 'be']),
    total: parseNumber(form[id === 'a' ? 'an' : 'bn']),
  }
  return checkArm(a) ? a : undefined
}
export function validLabels(form: Counts) {
  return (
    [form.outcome, form.period, form.a, form.b].every(
      (x) => x.trim().length > 0 && x.length <= 75,
    ) &&
    form.a.trim().normalize('NFKC').toLowerCase() !== form.b.trim().normalize('NFKC').toLowerCase()
  )
}
export function importDraft(source: string): Counts {
  const data: unknown = JSON.parse(source)
  if (
    typeof data !== 'object' ||
    !data ||
    !('format' in data) ||
    data.format !== 'millelens-counts-v1' ||
    !('fields' in data)
  )
    throw Error('Unknown format')
  const f = data.fields as Counts
  const safe: Counts = { ...emptyForm }
  for (const key of Object.keys(safe) as (keyof Counts)[]) {
    if (
      typeof f[key] !== 'string' ||
      f[key].length > 75 ||
      /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(f[key])
    )
      throw Error('Invalid input')
    safe[key] = f[key]
  }
  if (!validLabels(safe) || !getArm(safe, 'a') || !getArm(safe, 'b'))
    throw Error('Invalid observations')
  return safe
}
