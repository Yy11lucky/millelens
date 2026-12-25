import test from 'node:test'
import assert from 'node:assert/strict'
import { audit } from '../src/check/audit.ts'
import { byId, studies } from '../src/core/evidence.ts'
import { delta } from '../src/core/stats.ts'
import { examples } from '../evaluation/claims.ts'
import { suggestTopic } from '../src/check/retrieve.ts'
test('All default examples bind to a matching outcome in either language', () => {
  for (const s of studies)
    for (const i of [0, 1] as const)
      for (const lang of ['zh', 'en'] as const) {
        const e = s.endpoints[i]
        const x =
          lang === 'zh'
            ? e.name.zh + '，干预组' + delta(e, 'zh') + '。'
            : e.name.en + ': ' + delta(e, 'en') + ' with the intervention.'
        const hit = suggestTopic(x)
        assert.equal(hit?.study.id, s.id, x)
        assert.equal(hit?.index, i, x)
        assert.equal(hit?.ambiguous, false, x)
        assert.equal(audit(x, s, i).status, 'aligned', x)
        const opposite =
          lang === 'zh'
            ? x.replace(/(少|多)/g, (m) => (m === '少' ? '多' : '少'))
            : x.replace(/(fewer|more)/g, (m) => (m === 'fewer' ? 'more' : 'fewer'))
        assert.equal(audit(opposite, s, i).status, 'conflict', opposite)
        assert.equal(audit(x, s, i === 1 ? 0 : 1).status, 'review', x)
      }
})
test('Authored development checks', () => {
  for (const [id, i, , expected, text] of examples)
    assert.equal(audit(text, byId(id), i).status, expected, text)
})
test('Unseen clinical context, negation, reversed arm and unit corruption never pass', () => {
  const negative = [
    '对照组 HR=0.8',
    '安慰剂组的HR为0.8',
    '对照组相对干预组 HR=0.8',
    'the control group HR was 0.8',
    'HR 0.80 人',
    'HR 0.80 percentage points',
    '每千人每千人减少15人',
    '风险比 0.8',
    'safety outcome HR=0.8',
    '这不代表干预组每千人少15人',
    '每百万人中降低15人',
    '平均随访39.8个月，减少15人',
    '患癌率每千人下降15人。',
    '因心血管死亡每千人少15人',
    '我的心肌梗死风险每千人减少15人',
    '奥希替尼组每千人少15人',
    '治愈率每千人少15人',
    '心梗每千人少15人',
    'HR 0.8%',
    'HR=0.80（95%CI 0.72-0.90）',
    '低于15人每千人',
    'SELECT的对照组每千人少15人',
    '对照组比干预组每千人少15人',
    '每千人有15人减少了治疗',
    '每千人减少15元',
    '每千人减少15万元',
    'Control had 15 fewer per 1000 than intervention',
    'The treatment ONLY prevented 15 deaths per 1000.',
    'not HR 0.80',
    'HR = 0.80 (p<0.001)',
    'The treatment arm had 15 fewer deaths per 1000.',
    '血压下降了15mmHg 每千人',
    '最少每千人少15人',
    '干预组每10000人减少15人',
    'HR=0.8001',
    '这是肿瘤终点 HR=0.8',
    '干预组每千人少15例？',
    '干预组每千人少15例次',
    'per 1000 is .15 lower',
    'The trial reduced 15 symptoms per 1000',
    '0.8',
    '每 1000 人少 15 次',
  ]
  for (const x of negative) assert.notEqual(audit(x, byId('SELECT'), 0).status, 'aligned', x)
})
test('Normalization: case, full width, comma and nonbreaking spaces', () => {
  for (const x of [
    'HR＝０．８０',
    'ｈｒ 0.80',
    '每１，０００人少１５人',
    '每千人减少 15 人',
    '15 fewer per 1,000',
    '每一千人减少15例',
    '干预组每1000人下降15人',
    'HR\u00a0=\u00a00.80',
  ]) {
    assert.equal(audit(x, byId('SELECT'), 0).status, 'aligned', x)
  }
})
