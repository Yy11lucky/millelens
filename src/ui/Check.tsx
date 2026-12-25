import { useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpenText,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  FileSearch,
  LockKeyhole,
  ScanText,
  Search,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { audit, type Status, type Finding } from '../check/audit.ts'
import { suggestTopic } from '../check/retrieve.ts'
import { compare, delta, fraction, summary } from '../core/stats.ts'
import { FieldSelect, CopyButton } from './Shared.tsx'
import { type Index, useSession } from './context.tsx'

function ClaimPair({ finding }: { finding: Finding }) {
  const { t } = useSession()
  const { comparison, reason, extract } = finding
  if (!comparison || !extract) return null
  const unit =
    reason === 'hr'
      ? 'HR'
      : reason === 'points'
        ? t('个百分点', 'percentage points')
        : reason === 'per100'
          ? t('每百人', 'per 100')
          : t('每千人', 'per 1,000')
  const sign = (n: number) => (!n ? '' : n < 0 ? '−' : '+')
  const n = comparison.reference
  const places = reason === 'hr' ? 2 : Math.max(2, Math.min(8, extract.split('.')[1]?.length ?? 0))
  return (
    <div className="claim-pair">
      <div>
        <small>
          {t('原句数值', 'Claim')} · {unit}
        </small>
        <b>
          {sign(comparison.claimed)}
          {extract}
        </b>
      </div>
      <ArrowRight size={19} />
      <div>
        <small>
          {reason === 'hr' ? t('原文', 'Paper') : t('按人数换算', 'From counts')} · {unit}
        </small>
        <b>
          {reason === 'hr' ? '' : sign(n)}
          {Math.abs(n).toFixed(places)}
        </b>
      </div>
    </div>
  )
}

export function Check() {
  const { t, lang: l, study: s, index, go, show } = useSession()
  const e = s.endpoints[index]
  const value = compare(e)
  const amt = e.hazard
    ? Math.round(Math.abs(e.hazard[0] - 1) * 100)
    : Math.abs(Math.round(value.gap))
  const wrong = t(
    e.name.zh + '的发生比例' + (value.lower ? '下降了' : '增加了') + amt + ' 个百分点。',
    'The proportion with ' +
      e.name.en.toLowerCase() +
      ' ' +
      (value.lower ? 'fell' : 'rose') +
      ' by ' +
      amt +
      ' percentage points.',
  )
  const examples = [
    [t('百分点', 'Points'), wrong],
    [
      t('每千人差', 'Per 1,000'),
      t(
        e.name.zh + '，干预组' + delta(e, 'zh') + '。',
        e.name.en + ': ' + delta(e, 'en') + ' with the intervention.',
      ),
    ],
    [
      t('结局错配', 'Wrong outcome'),
      t(
        s.endpoints[1 - index].name.zh + '，干预组' + delta(e, 'zh') + '。',
        s.endpoints[1 - index].name.en + ': ' + delta(e, 'en') + ' with the intervention.',
      ),
    ],
    [
      t('人群外推', 'Generalization'),
      t(
        '所有人都能得到和这项试验一样的结果。',
        'Everyone will have the same result as in this study.',
      ),
    ],
  ]
  // A selected example follows the current record. A user's own words survive
  // endpoint changes, but the verdict belongs only to the reviewed selection.
  const [example, selectExample] = useState<number | null>(0)
  const [draft, setDraft] = useState('')
  const [last, commit] = useState('')
  const verdict = useRef<HTMLElement>(null)
  const input = example === null ? draft : examples[example][1]
  const context = s.id + '-' + index
  function check() {
    if (!input.trim()) return
    commit(context)
    if (matchMedia('(max-width:815px)').matches) {
      requestAnimationFrame(() => {
        verdict.current?.focus({ preventScroll: true })
        verdict.current?.scrollIntoView({ block: 'start' })
      })
    }
  }
  const submitted = example !== null || last === context ? input.trim() : ''
  const result = submitted ? audit(submitted, s, index) : undefined
  const hit = suggestTopic(submitted)
  const reset = (v: string) => {
    selectExample(null)
    setDraft(v)
    commit('')
  }
  const labels: Record<Status, string> = {
    conflict: t('数值或方向冲突', 'Numerical conflict'),
    review: t('需要人工复核', 'Review needed'),
    aligned: t('数字吻合', 'Number aligned'),
  }
  const badge = { conflict: TriangleAlert, review: CircleAlert, aligned: CheckCheck }
  const Icon = badge[result?.status ?? 'review']
  const sourceText = summary(s, index, l)
  const note = t(
    '只检查数字、单位和比较方向。未验证整句话的医学正确性。',
    'Only numerical alignment is checked. This is not verification of the whole medical claim.',
  )
  const report = result
    ? [
        s.id + ' · ' + e.name[l],
        submitted,
        labels[result.status],
        result.detail[l],
        sourceText,
        e.context[l],
        'https://doi.org/' + s.doi,
        note,
      ].join('\n')
    : ''
  return (
    <div className="page">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            <FileSearch size={17} />
            {t('循证审阅', 'Evidence review')}
          </div>
          <h1>{t('核查一句临床表述', 'Check one trial statement')}</h1>
          <p>
            {t(
              '先选研究与结局，再核对一条带单位的数字。默认比较方向为干预组相对对照组。',
              'Choose the study and outcome, then check one value with a unit. Compare intervention against control.',
            )}
          </p>
        </div>
        <div className="local">
          <LockKeyhole size={16} />
          {t('仅在本机计算', 'On device only')}
        </div>
      </header>
      <div className="audit-grid">
        <div className="panel audit-input">
          <div className="panel-title">
            <h2>
              <ScanText />
              {t('待核表述', 'Statement')}
            </h2>
            <FieldSelect />
          </div>
          <div className="choose-endpoint">
            <label htmlFor="endpoint">{t('对照结局', 'Compare against')}</label>
            <select
              id="endpoint"
              value={index}
              onChange={(e) => go('check', s, +e.target.value as Index)}
            >
              {s.endpoints.map((ep, i) => (
                <option key={i} value={i}>
                  {ep.name[l]}
                </option>
              ))}
            </select>
            <small>
              {s.intervention[l]} vs {s.control[l]} · {s.period[l]}
            </small>
          </div>
          <span className="example-title">{t('试试这些例句', 'Sample statements')}</span>
          <div className="example-row">
            {examples.map(([name], i) => (
              <button
                className="example"
                aria-pressed={example === i}
                key={name}
                onClick={() => {
                  selectExample(i)
                  commit('')
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <textarea
            value={input}
            rows={4}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => reset(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                check()
              }
            }}
            maxLength={300}
            aria-label={t('待核表述', 'Statement')}
            placeholder={t(
              '试试“干预组每千人少 15 人”。请勿输入个人信息。',
              'Try “15 fewer per 1,000”. No personal information.',
            )}
          />
          <div className="input-tools">
            <button className="text-btn" onClick={() => reset('')}>
              {t('清空', 'Clear')}
            </button>
            <small>{input.length} / 300</small>
          </div>
          <button
            className="btn primary"
            disabled={!input.trim()}
            onClick={check}
            aria-keyshortcuts="Control+Enter Meta+Enter"
          >
            <Search />
            {t('核查表述', 'Check statement')}
            <kbd aria-hidden="true">
              {/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} ↵
            </kbd>
          </button>
          <details className="explain">
            <summary>{t('核查范围与局限', 'How this works and where it stops')}</summary>
            <p>
              {t(
                '本地字符片段检索会提示可能关联的结局，再用固定规则核对每千人或每百人的差、百分点差、单组百分比和 HR。候选结局不确定时转人工复核。',
                'Local character n-gram retrieval suggests a topic. Rules check per-1,000 or per-100 differences, percentage points, a single arm percentage or HR. Uncertain topic matches are flagged.',
              )}
            </p>
            <p>
              {t(
                '仅限所选试验的六个内置结局。否定句、长句、多值、时间外推和模糊比较可能被漏识别。只供审阅练习，不能自动批准医学文稿。',
                'Limited to six outcomes across three trials. Negations, complex claims, multiple numbers, time frames or ambiguous references may be missed. Never auto-approve content.',
              )}
            </p>
          </details>
        </div>
        <section className="panel verdict" ref={verdict} tabIndex={-1} aria-live="polite">
          {result ? (
            <>
              <div className={'verdict-head ' + result.status}>
                <div className="state-line">
                  <Icon size={24} />
                  <h2>{labels[result.status]}</h2>
                </div>
                <ClaimPair finding={result} />
                {!result.comparison && <p>{result.detail[l]}</p>}
                {result.status === 'aligned' && <small>{note}</small>}
              </div>
              <div className="verdict-body">
                {hit && !hit.ambiguous && (hit.study !== s || hit.index !== index) && (
                  <div className="topic-hint">
                    <Sparkles size={16} />
                    <span>
                      {t('文本更接近', 'Possible match')} {hit.study.id} ·{' '}
                      {hit.study.endpoints[hit.index].name[l]}
                    </span>
                  </div>
                )}
                <div className="panel-title">
                  <h3>
                    {s.id} · {e.name[l]}
                  </h3>
                  <button className="text-btn" onClick={() => show('evidence')}>
                    {t('出处', 'Source')}
                    <ChevronRight />
                  </button>
                </div>
                <div className="check-counts">
                  <span>
                    {s.control[l]}
                    <b>{fraction(e.control)}</b>
                  </span>
                  <ArrowRight size={18} />
                  <span>
                    {s.intervention[l]}
                    <b>{fraction(e.intervention)}</b>
                  </span>
                </div>
                {e.hazard && ['points', 'relative', 'hr'].includes(result.reason) && (
                  <div className="note">
                    <strong>
                      {t('原文 HR', 'Published HR')} {e.hazard[0].toFixed(2)} · 95% CI{' '}
                      {e.hazard[1].toFixed(2)}–{e.hazard[2].toFixed(2)}
                    </strong>
                    {t(
                      'HR 比较随访中的瞬时风险。两组实际发生比例相差约 ' +
                        Math.abs(value.gap / 10).toFixed(2) +
                        ' 个百分点，这个数要用原始人数计算。',
                      'The HR compares instantaneous hazards. The gap of about ' +
                        Math.abs(value.gap / 10).toFixed(2) +
                        ' percentage points comes from the observed counts.',
                    )}
                  </div>
                )}
                <h3>
                  <BookOpenText />
                  {t('可供复核的原始信息', 'Evidence for review')}
                </h3>
                <p>{sourceText}</p>
                <small>{e.context[l]}</small>
                <div className="actions">
                  <CopyButton text={report} label={t('复制审阅记录', 'Copy review')} />
                  <button className="text-btn" onClick={() => go('read')}>
                    {t('看千人图', 'View dots')}
                    <ArrowRight />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="await-audit">
              <ScanText size={36} />
              <h3>{t('等待核查', 'Ready to check')}</h3>
              <p>{note}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
