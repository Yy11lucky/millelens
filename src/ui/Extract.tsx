import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, FileText, TriangleAlert } from 'lucide-react'
import { extractCounts, maxExcerpt, type Candidate } from '../core/extract.ts'
import { fraction, observed } from '../core/stats.ts'
import { emptyForm, validLabels, type Counts } from '../core/custom.ts'
import { SheetFrame } from './Shared.tsx'
import { useSession } from './context.tsx'

type ArmKey = 'a' | 'b'
type Props = { onClose: () => void; transfer: (fields: Counts) => void }
type Names = Pick<Counts, 'outcome' | 'period' | 'a' | 'b'>
export function Extract({ onClose, transfer }: Props) {
  const { t } = useSession()
  const sample = t(
    '虚构教学示例。30 天内，干预组 200 人中有 11 人（5.5%）再次就诊，对照组 18/200（9.0%）再次就诊。',
    'Fictional example. By day 30, 11 of 200 people (5.5%) in the intervention group and 18/200 (9.0%) in the control group had a repeat visit.',
  )
  const [text, setText] = useState('')
  const [pick, choose] = useState({ a: -1, b: -1 })
  const [stage, advance] = useState(false)
  const [confirmed, confirm] = useState(false)
  const [names, name] = useState<Names>({ outcome: '', period: '', a: '', b: '' })
  const rows = useMemo(() => extractCounts(text), [text])
  const a = rows[pick.a],
    b = rows[pick.b]
  const ready = !!(a && b && a !== b && !a.issue && !b.issue)
  const allowed = ready && confirmed && validLabels({ ...emptyForm, ...names })
  function edit(next: string) {
    setText(next)
    choose({ a: -1, b: -1 })
    confirm(false)
    name({ outcome: '', period: '', a: '', b: '' })
  }
  function assign(side: ArmKey, i: number) {
    const other = side === 'a' ? 'b' : 'a'
    choose({
      ...pick,
      [side]: pick[side] === i ? -1 : i,
      [other]: pick[other] === i ? -1 : pick[other],
    })
    name({ ...names, a: '', b: '' })
    confirm(false)
  }
  const issue = (row: Candidate) => {
    if (row.issue === 'count') return t('人数格式或范围有误', 'Invalid counts or grouping')
    if (row.issue === 'percent')
      return (
        t('百分比不符，按人数计算约为 ', 'Percentage differs. Counts imply about ') +
        (100 * observed(row)).toFixed(3) +
        '%'
      )
    if (row.issue === 'date') return t('疑似日期，请手动核实', 'Possible date. Check manually.')
    return t('可能包含人时、单位或其他数值', 'Possible rate, quantity or other unit')
  }
  const excerpt = (row: Candidate) => (
    <p className="excerpt">
      {row.before}
      <mark>{row.raw}</mark>
      {row.after}
    </p>
  )
  const group = (side: ArmKey) =>
    side === 'a' ? t('A 对照组', 'A Control') : t('B 干预组', 'B Intervention')
  const field = (key: keyof Names, label: string, placeholder: string) => (
    <label className="assign-label">
      {label}
      <input
        name={'extract-' + key}
        maxLength={75}
        required
        value={names[key]}
        autoComplete="off"
        placeholder={placeholder}
        onChange={(e) => {
          name({ ...names, [key]: e.target.value })
          confirm(false)
        }}
      />
    </label>
  )
  const changeStage = (next: boolean) => {
    confirm(false)
    advance(next)
  }
  const next = () => {
    if (allowed)
      transfer({
        ...names,
        ae: String(a.events),
        an: String(a.total),
        be: String(b.events),
        bn: String(b.total),
      })
  }
  return (
    <SheetFrame
      key={stage ? 2 : 1}
      title={
        stage
          ? t('确认两组对应关系', 'Confirm assignments')
          : t('从摘要提取人数', 'Extract participant counts')
      }
      styleName="extract"
      onClose={onClose}
    >
      {!stage ? (
        <>
          <p>
            {t(
              '粘贴一小段公开研究结果。只读取人数和紧随其后的百分比，请勿粘贴个人信息。',
              'Paste published results only. This reads explicit counts and an immediately following percentage. Avoid personal data.',
            )}
          </p>
          <div className="panel-title">
            <label htmlFor="excerpt">{t('原文片段', 'Excerpt')}</label>
            <button className="text-btn" onClick={() => edit(sample)}>
              <FileText />
              {t('试用虚构示例', 'Try fictional sample')}
            </button>
          </div>
          <textarea
            id="excerpt"
            maxLength={maxExcerpt}
            rows={3}
            value={text}
            onChange={(e) => edit(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            placeholder={t(
              '支持 18/200、18 of 200、200 人中有 18 人。',
              'Try 18/200 or 18 of 200 (9%).',
            )}
          />
          <div className="input-tools">
            <button className="text-btn" onClick={() => edit('')}>
              {t('清空', 'Clear')}
            </button>
            <small>
              {text.length} / {maxExcerpt}
            </small>
          </div>
          {text.trim() && (
            <p role="status">
              {!rows.length
                ? t(
                    '未找到可识别的人数。仅给出百分比时无法反推。',
                    'No count pairs found. Percentages alone cannot be converted to counts.',
                  )
                : rows.length > 10
                  ? t(
                      '候选过多，请缩短到同一个结局。',
                      'Too many matches. Shorten to a single outcome.',
                    )
                  : t(
                      '请标明 A 和 B，不根据原文顺序猜测组别。',
                      'Assign A and B explicitly. Group order is not inferred.',
                    )}
            </p>
          )}
          {rows.length <= 10 &&
            rows.map((row, i) => (
              <div className={'candidate' + (row.issue ? ' blocked' : '')} key={i}>
                {excerpt(row)}
                {row.issue ? (
                  <div className="extract-warning">
                    <TriangleAlert size={15} />
                    {issue(row)}
                  </div>
                ) : (
                  <div className="assign-line">
                    <strong>{fraction(row)}</strong>
                    <div className="assign-buttons">
                      {(['a', 'b'] as const).map((side) => (
                        <button
                          className="example"
                          key={side}
                          aria-pressed={pick[side] === i}
                          onClick={() => assign(side, i)}
                        >
                          {pick[side] === i && <Check size={14} />}
                          {group(side)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          <div className="extract-bottom">
            <small>
              {t('仅在本机解析，不保存原文。', 'Local parsing. Excerpt discarded on close.')}
            </small>
            <button className="btn primary" disabled={!ready} onClick={() => changeStage(true)}>
              {t('核对分组', 'Review groups')}
              <ArrowRight />
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            {t(
              '请根据论文填写组名与结局。确认后会替换当前对照表，原文不会写入草稿。',
              'Enter labels from the study. This will replace the current form. The excerpt is excluded from drafts.',
            )}
          </p>
          {(['a', 'b'] as const).map((side) => {
            const row = rows[pick[side]]
            return (
              <div className="candidate" key={side}>
                {field(side, group(side) + ' · ' + fraction(row), t('填写组名', 'Group name'))}
                {excerpt(row)}
              </div>
            )
          })}
          {field('outcome', t('观察结局', 'Outcome'), t('例如，再次就诊', 'e.g. Repeat visit'))}
          {field('period', t('随访时间', 'Follow-up'), t('例如，30 天', 'e.g. 30 days'))}
          {names.a.trim() &&
            names.b.trim() &&
            !validLabels({ ...emptyForm, ...names, outcome: 'x', period: 'x' }) && (
              <small role="alert">
                {t('请使用不同的组名。', 'Use distinct names for the two groups.')}
              </small>
            )}
          <label className="confirm-pair">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => confirm(e.target.checked)}
            />
            {t(
              '我已核对组别、结局、观察期和分析人群，分子是发生事件的人数。',
              'I checked the arms, outcome, time window and analysis populations. Numerators count people who had an event.',
            )}
          </label>
          <div className="extract-bottom">
            <button className="text-btn" onClick={() => changeStage(false)}>
              <ArrowLeft />
              {t('返回原文', 'Back')}
            </button>
            <button className="btn primary" disabled={!allowed} onClick={next}>
              {t('替换当前对照', 'Replace data')}
              <ArrowRight />
            </button>
          </div>
        </>
      )}
    </SheetFrame>
  )
}
