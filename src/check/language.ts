import type { Study } from '../core/evidence.ts'
import { phrases } from './lexicon.ts'

/**
 * Closed, intentionally small vocabulary for the positive path. It is not
 * enough for the digits to agree: all non-numeric material has to be part of
 * the study, a supported outcome alias, or the comparison grammar.
 */
const allowed = [
  'recorded',
  '接受',
  '约有',
  '的',
  '在',
  '为',
  '是',
  '上',
  '相对',
  '提高',
  '降低',
  '下降',
  '增加',
  '升高',
  '减少',
  '上升',
  '比例',
  '发生',
  '绝对',
  '风险',
  '观察到',
  '观察',
  '约',
  '了',
  '少',
  '多',
  '低',
  '高',
  '主要终点',
  '主要结局',
  '安全性结局',
  '事件',
  '实际',
  '干预组',
  '研究组',
  '试验组',
  '治疗组',
  '对照组',
  '有',
  '组',
  '中',
  '共',
  '一共',
  '报告',
  '研究',
  '显示',
  '结果',
  '数据',
  '相差',
  '差异',
  '人',
  '例',
  '名',
  '个',
  '百分点',
  '危险比',
  '风险比',
  '患者',
  '大概',
  '大约',
  '参与者',
  '受试者',
  '其中',
  'the',
  'this',
  'study',
  'trial',
  'in',
  'observed',
  'reported',
  'for',
  'experienced',
  'with',
  'had',
  'an',
  'a',
  'there',
  'was',
  'is',
  'of',
  'to',
  'by',
  'at',
  'rate',
  'rates',
  'risk',
  'group',
  'arm',
  'primary',
  'safety',
  'outcome',
  'endpoint',
  'hr',
  'hazard ratio',
  'people',
  'events',
  'event',
  'participants',
  'treatment',
  'intervention',
  'control',
  'than',
  'lower',
  'fewer',
  'more',
  'less',
  'higher',
  'about',
  'approximately',
  'rose',
  'fell',
  'percentage points',
  'percentage point',
  'increased',
  'decreased',
  'reduced',
  'increase',
  'decrease',
  'absolute',
  'reduction',
  'difference',
  'proportion',
  'were',
  'and',
  'patients',
]
function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().replaceAll('‑', '-')
}
const control = /安慰剂|对照|\b(?:placebo|control|comparator)\b/i
export function reversedOrUnclear(text: string) {
  return (
    control.test(text) ||
    /降低到|减少到|降低至|下降至|升至|升高到|fell to|rose to|(?:fewer|less|more) than/.test(text)
  )
}
export function inVocabulary(s: Study, index: 0 | 1, text: string) {
  const aliases = [...phrases[s.id][index], ...Object.values(s.endpoints[index].name)]
  const arms = [...Object.values(s.intervention), ...Object.values(s.control)]
  if (s.id === 'POINT') arms.push('氯吡格雷', 'clopidogrel')
  let rest = text.replace(/@[kh]/g, ' ').replace(/\d+(?:\.\d+)?/g, ' ')
  const words = [...aliases, ...arms, s.id, ...allowed]
    .map(normalize)
    .sort((a, b) => b.length - a.length)
  // Bound Latin tokens to avoid consuming pieces of unknown medical terms.
  for (const word of words) {
    if (/[a-z]/.test(word))
      rest = rest.replace(new RegExp('\\b' + word.replaceAll('+', '\\+') + '\\b', 'g'), ' ')
    else rest = rest.replaceAll(word, ' ')
  }
  return /^[\s.%:,。!、()=;]*$/u.test(rest)
}
export function adjacentChange(text: string) {
  return /(?:降低|减少|下降|少|增加|升高|上升|多|提高)(?:了|约|大约|大概|\s)*\d|\d(?:\s*)(?:fewer|more|less|higher|lower)\b|(?:decreased?|increased?|rose|fell|reduced|reduction|lower|higher)\s+(?:by\s+|of\s+)?(?:about\s+)?\d/.test(
    text,
  )
}
