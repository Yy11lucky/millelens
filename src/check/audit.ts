import { both, studies, type Study, type Local } from '../core/evidence.ts'
import { compare, dots, observed, rate } from '../core/stats.ts'
import { suggestTopic } from './retrieve.ts'
import { inVocabulary, adjacentChange, reversedOrUnclear } from './language.ts'

export type Status = 'conflict' | 'review' | 'aligned'
export type Reason =
  | 'trial'
  | 'population'
  | 'endpoint'
  | 'context'
  | 'scope'
  | 'time'
  | 'compound'
  | 'relative'
  | 'arm'
  | 'per1000'
  | 'per100'
  | 'points'
  | 'hr'
  | 'unknown'
export interface Finding {
  status: Status
  reason: Reason
  detail: Local
  extract?: string
  // Only explicit, unambiguous comparisons are eligible for a paired display.
  comparison?: { claimed: -1 | 0 | 1; reference: number }
}
const review = (reason: Reason, zh: string, en: string): Finding => ({
  status: 'review',
  reason,
  detail: both(zh, en),
})
const many = () =>
  review(
    'compound',
    '一句中有多个数值、修饰词或否定。请拆成单句，分别核对。',
    'Several values, qualifiers or a negation need review. Check one assertion at a time.',
  )
const other = () =>
  review(
    'endpoint',
    '这句话可能指向其他结局。请核实结局名称和研究，再检查数字。',
    'The statement may refer to another outcome. Verify the selected outcome and study first.',
  )
const direction = (s: string) => {
  const down = /(降低|下降|减少|低了|少|减低|减[了约]|fewer|decreas|lower|reduc|fell|less)/i.test(s)
  const up =
    /(升高|增加|升了|上升|高了|增多|提高|更多|多了|多约|多\s*\d|increas|higher|more|rose|greater)/i.test(
      s,
    )
  return down === up ? 0 : down ? -1 : 1
}
function close(value: string, expected: number) {
  // Compare at the precision actually asserted. Do not let huge rounding
  // margins collapse a nonzero event into a factual zero.
  if (!Number.isFinite(+value) || (+value === 0 && expected !== 0)) return false
  const decimals = Math.min(8, value.split('.')[1]?.length ?? 0)
  const scale = 10 ** decimals
  return Math.round(expected * scale + 1e-9) === Math.round(+value * scale)
}
const andDirection = (s: string, n: number) => direction(s) === Math.sign(n)
const same = (v: string, expected: number) => close(v, Math.abs(expected))
function mark(
  reason: Reason,
  value: string,
  ok: boolean,
  zh: string,
  en: string,
  comparison?: Finding['comparison'],
): Finding {
  return {
    status: ok ? 'aligned' : 'conflict',
    reason,
    extract: value,
    detail: both(zh, en),
    comparison,
  }
}
const num = /\d+(?:\.\d+)?/g

/** Compares one bounded, affirmative numerical expression with the manually
 * selected endpoint. Retrieval can veto a check but never approve one. */
export function audit(input: string, s: Study, index: 0 | 1): Finding {
  const e = s.endpoints[index],
    diff = compare(e)
  let text = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/[‐‑–—]/g, '-')
    .trim()
  const known: Record<Study['id'], RegExp> = {
    SELECT: /\bselect\b/,
    'DAPA-CKD': /\bdapa[- ]?ckd\b/,
    POINT: /\bpoint\b/,
  }
  // The word "point" can also be a unit in English.
  const sourceText = text.replace(/percentage points?/g, '')
  if (
    studies.some(({ id }) => id !== s.id && known[id].test(sourceText)) ||
    studies.some(
      (x) =>
        x.id !== s.id &&
        (text.includes(x.intervention.zh) || text.includes(x.intervention.en.toLowerCase())),
    )
  ) {
    return review(
      'trial',
      '句中研究或干预与所选研究不符。不要跨试验借用分母。',
      'The named study or intervention differs from your selection. Do not borrow denominators across trials.',
    )
  }
  if (
    /所有人|任何人|每个人|每位患者|每个患者|保证|必定|一定会|适用于|所有患者|健康人|年轻人|全部人群|everyone|every patient|all patients|guarantee|my own risk|healthy people/.test(
      text,
    )
  ) {
    return review(
      'population',
      '研究观察不能直接外推给每一个人。请对照入组条件。',
      'The trial does not establish the result for every person. Check who was enrolled.',
    )
  }
  if (
    /死亡|死于|卒中|透析|治愈|心梗|心肌梗死|mortality|deaths?|dialysis|cure|heart attack|infarction|stroke/.test(
      text,
    )
  ) {
    return review(
      'scope',
      '单个组成事件或治愈结论不能由这个汇总指标推出。',
      'A component or cure claim cannot be inferred from this aggregate endpoint.',
    )
  }
  if (
    /(?:天|个月|月|年|days?|months?|years?)\s*(?:后|内|later|after)?|年化|annualized/.test(text)
  ) {
    return review(
      'time',
      '请人工确认时间单位、随访统计方式和观察窗口。这里不把不同随访期折算成年风险。',
      'Check the time window and whether follow-up is mean, median or fixed. This tool never annualizes risk.',
    )
  }
  const topic = suggestTopic(text)
  if (topic && (topic.ambiguous || topic.study.id !== s.id || topic.index !== index)) return other()
  if (
    (index === 1 && /主要(?:终点|结局)|\bprimary\b/.test(text)) ||
    (index === 0 && /安全性结局|\bsafety\b/.test(text))
  )
    return other()
  if (
    /(?:没有|不是|并非|否认|未发生|未记录|不足\s*\d|不超过|少于|至少|至多|不低于|不到|小于|大于|超过|无事件|不等于|不良事件以外|并未|不会|不能|不再|不比|[<>≥≤?？@]|\bnot\b|\bno\b|never|didn['’]?t|without|at (?:least|most)|more than|less than|event.free|no events|noted no|per year|[±~-]\s*\d|\d+\s*至\s*\d)/.test(
      text,
    )
  )
    return many()
  if (
    /万|百万|[0-9]\s*次|[\d.]\.\d*\.\d|(?:^|[^0-9])\.\d|[,;]\d+[.,]\d+|%.*%|每人年|最少|不代表|低于|高于/.test(
      text,
    )
  )
    return many()
  text = text
    .replace(
      /(?:每\s*(?:1000|一千|千)|per\s*1000)(?!\d|\.\d)\s*(?:名?(?:人|例|患者|受试者)|participants?|people)?/g,
      ' @k ',
    )
    .replace(
      /(?:每\s*(?:100|一百|百)|per\s*100)(?!\d|\.\d)\s*(?:名?(?:人|例|患者|受试者)|participants?|people)?/g,
      ' @h ',
    )
  const values = text.match(num) ?? []
  if (values.length > 1 || (text.match(/@[kh]/g)?.length ?? 0) > 1) return many()
  if (!values.length)
    return review(
      'unknown',
      '没有可核对的单一数字。请写明数值、单位和比较对象。',
      'No single value was found. Include a number, unit and comparison.',
    )
  const value = values[0]!
  if (!inVocabulary(s, index, text))
    return review(
      'scope',
      '存在未识别的词、单位或结局。请使用一项明确的组别、结局和数值。',
      'Some terms, units or endpoints are outside the supported scope. Use one clear group, outcome and measure.',
    )
  if (/(?:\bhr\b|风险比|危险比|hazard ratio)/.test(text)) {
    if (
      !e.hazard ||
      !/(?:\bhr|hazard ratio)\s*(?:为|是|[:=]|of|was|is)?\s*\d+(?:\.\d+)?\s*[.)。!]*$/.test(text) ||
      /%|@|百分点|percentage points?/.test(text) ||
      reversedOrUnclear(text) ||
      direction(text)
    )
      return review(
        'hr',
        '请检查是否有原文 HR、比较方向是否正确。请明确写 HR 或 hazard ratio，并单独核对其数值。',
        'Check the published HR and comparison direction. State HR or hazard ratio explicitly and check the estimate alone.',
      )
    const hr = e.hazard[0]
    return mark(
      'hr',
      value,
      +value === hr,
      '主论文给出的 HR 为 ' + hr.toFixed(2) + '。它不等同于绝对风险差。',
      'The published HR is ' + hr.toFixed(2) + '. This is not an absolute risk difference.',
      { claimed: 0, reference: hr },
    )
  }
  if (/\d\s*%/.test(text) && direction(text) !== 0)
    return review(
      'relative',
      '“降低或增加百分之几”没有明确统计量。请区分 HR、相对风险变化和绝对百分点差。',
      'A percent change needs a named measure. Distinguish the HR, relative risk change and absolute percentage points.',
    )
  if (text.includes('@') && /%|百分点|percentage point|\d\s*(?:次|天|年|例次|mg|kg)/.test(text))
    return many()
  const points = /\d\s*(?:个?百分点|percentage points?)/.test(text)
  if (text.includes('@k') || text.includes('@h') || points) {
    const k = text.includes('@k')
    const why = k ? 'per1000' : points ? 'points' : 'per100'
    const denom = k ? '1,000' : '100'
    if (direction(text) === 0)
      return review(
        'context',
        '请写明干预组相对对照组是增加还是减少。',
        'Specify whether the intervention has more or fewer events than the comparator.',
      )
    const n = diff.gap / (k ? 1 : 10)
    if (reversedOrUnclear(text) || !adjacentChange(text))
      return review(
        'context',
        '为避免读反比较方向，请使用“干预组每千人少/多 X 人”的句式。',
        'Check comparison direction. Use “intervention: X fewer/more per 1,000” to remove ambiguity.',
      )
    const q = Math.abs(n).toFixed(2)
    const zh = points
      ? '两组观察比例相差约 ' + q + ' 个百分点。'
      : '每 ' + denom + ' 人中，干预组约' + (n > 0 ? '多 ' : '少 ') + q + ' 人。'
    const en = points
      ? 'The gap is about ' + q + ' percentage points.'
      : 'The intervention group has about ' +
        q +
        (n > 0 ? ' more' : ' fewer') +
        ' per ' +
        denom +
        '.'
    return mark(why, value, andDirection(text, n) && same(value, n), zh, en, {
      claimed: direction(text),
      reference: n,
    })
  }
  if (/\d\s*%/.test(text)) {
    const active =
      text.includes(s.intervention.zh.normalize('NFKC')) ||
      text.includes(s.intervention.en.toLowerCase()) ||
      /干预组|治疗组|试验组|intervention|treatment (?:group|arm)|clopidogrel|氯吡格雷/.test(text)
    const control = /安慰剂|对照组|placebo|control (?:group|arm)/.test(text)
    if (active === control)
      return review(
        'context',
        '请指定一个组别，分别核查两组的百分比。',
        'Specify just one arm for this percentage.',
      )
    const arm = active ? e.intervention : e.control
    return mark(
      'arm',
      value,
      same(value, 100 * observed(arm)),
      '所选组的观察比例为 ' + rate(arm) + '，约合每千人 ' + dots(arm) + ' 人。',
      'Observed proportion in this arm: ' + rate(arm) + ', about ' + dots(arm) + ' per 1,000.',
    )
  }
  return review(
    'unknown',
    '尚不能确定单位。支持每千人差、百分点差、单组百分比或 HR。',
    'Measure unclear. Try a per-1,000 difference, percentage points, an arm percentage or HR.',
  )
}
