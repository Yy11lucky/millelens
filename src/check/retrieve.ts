import { phrases } from './lexicon.ts'
import { studies, type Study } from '../core/evidence.ts'

// Allocation, unit and framing words must not vote for a clinical topic.
const stopWords = new Set(
  'the and for due per was risk trial with from event events outcomes than patients group arm intervention control treatment placebo participants percentage points people fewer more each decrease increased'.split(
    ' ',
  ),
)

// Character n-grams work across mixed English and unsegmented Chinese.
// Repeated terms are binary to keep repetition from drowning out a second topic.
function grams(text: string) {
  const tokens = new Set<string>()
  for (const m of text
    .normalize('NFKC')
    .toLowerCase()
    .matchAll(/[\u3400-\u9fff]+|[a-z]{3,}/g)) {
    const word = m[0],
      latin = /^[a-z]/.test(word)
    if (latin && stopWords.has(word)) continue
    if (latin) tokens.add('=' + word)
    for (let n = latin ? 3 : 2; n <= 4; n++)
      for (let i = 0; i <= word.length - n; i++) {
        const piece = word.slice(i, i + n)
        if (!/^(下降|减少|主要|风险|事件|发生|不足|治疗|试验|结局|相关)$/.test(piece))
          tokens.add(piece)
      }
  }
  return tokens
}
const topics = studies.flatMap((study) => ([0, 1] as const).map((index) => ({ study, index })))
const entries = topics.flatMap(({ study, index }, label) =>
  phrases[study.id][index].map((p) => ({ label, g: grams(p) })),
)
const vocab = new Map<string, number>()
for (const { g } of entries) for (const w of g) vocab.set(w, 1 + (vocab.get(w) ?? 0))
const w2 = (w: string) => Math.log((entries.length + 1) / (1 + (vocab.get(w) ?? 0))) ** 2
type Hit = { study: Study; index: 0 | 1; score: number; ambiguous: boolean }
export function suggestTopic(input: string): Hit | undefined {
  const g = grams(input)
  const row = new Array<number>(topics.length).fill(0)
  let length = 0
  for (const w of g) if (vocab.has(w)) length += w2(w)
  if (!length) return
  for (const { label, g: ref } of entries) {
    let dot = 0,
      norm = 0
    for (const w of ref) {
      const weight = w2(w)
      norm += weight
      if (g.has(w)) dot += weight
    }
    if (!norm) continue
    const similarity = dot / Math.sqrt(length * norm)
    row[label] = Math.max(row[label], similarity)
  }
  const [best, next] = row
    .map((score, label) => ({ score, label }))
    .sort((a, b) => b.score - a.score)
  if (best.score < 0.35) return
  return {
    ...topics[best.label],
    score: best.score,
    ambiguous: next.score >= 0.46 && best.score - next.score < 0.22,
  }
}
