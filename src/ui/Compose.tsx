import { useState } from 'react'
import {
  ArrowRightLeft,
  Calculator,
  Download,
  Import,
  RefreshCw,
  TableProperties,
  FileJson,
  TriangleAlert,
  ScanText,
} from 'lucide-react'
import { Extract } from './Extract.tsx'
import { compare, fmt } from '../core/stats.ts'
import {
  emptyForm,
  getArm,
  fromStudy,
  validLabels,
  importDraft,
  type Counts,
} from '../core/custom.ts'
import { useSession } from './context.tsx'
import { Comparison } from './Comparison.tsx'
import { AtlasField } from '../scene/AtlasField.tsx'
import { CopyButton } from './Shared.tsx'

export function Compose() {
  const { study, index, t, lang } = useSession()
  const [form, setForm] = useState<Counts>(() => fromStudy(study, index, lang))
  const [message, tell] = useState('')
  const [error, alert] = useState(false)
  const [extract, open] = useState(false)
  const a = getArm(form, 'a'),
    b = getArm(form, 'b')
  const labels = validLabels(form)
  const diff = a && b ? compare({ control: a, intervention: b }) : undefined
  const valid = !!(a && b && labels)
  const amount = diff?.equal
    ? t('两组相同', 'Same in both groups')
    : diff && Math.abs(diff.gap) < 0.01
      ? t('差值不足 0.01 人', 'Gap under 0.01')
      : diff
        ? Math.abs(diff.gap).toFixed(2)
        : ''
  const deltaText =
    diff && !diff.equal && Math.abs(diff.gap) >= 0.01
      ? lang === 'zh'
        ? '每千人约' + (diff.lower ? '少 ' : '多 ') + amount + ' 人'
        : 'About ' + amount + (diff.lower ? ' fewer' : ' more') + ' per 1,000'
      : amount
  const explanation =
    a && b
      ? t('自填数据，未经核实。', 'Unverified, user-entered data. ') +
        form.outcome +
        ' · ' +
        form.period +
        ' · ' +
        form.a +
        ' ' +
        a.events +
        '/' +
        a.total +
        ' vs ' +
        form.b +
        ' ' +
        b.events +
        '/' +
        b.total +
        ' · ' +
        form.b +
        ' vs ' +
        form.a +
        ' · ' +
        deltaText
      : ''
  const clear = () => {
    tell('')
    alert(false)
  }
  const field = (name: keyof Counts, title: string, numeric = false) => (
    <label>
      {title}
      <input
        name={name}
        required
        autoComplete="off"
        value={form[name]}
        maxLength={numeric ? 16 : 75}
        inputMode={numeric ? 'numeric' : 'text'}
        onChange={(e) => {
          clear()
          setForm({ ...form, [name]: e.target.value })
        }}
      />
    </label>
  )
  const arm = (first: boolean) => {
    const invalid = first ? !a && form.ae && form.an : !b && form.be && form.bn
    return (
      <fieldset>
        <legend>
          <i className={first ? 'tag a' : 'tag b'}>{first ? 'A' : 'B'}</i>
          {first ? t('对照组', 'Comparator') : t('干预组', 'Intervention')}
        </legend>
        {field(first ? 'a' : 'b', t('组名', 'Name'))}
        <div className="halves">
          {field(first ? 'ae' : 'be', t('发生人数', 'Events'), true)}
          {field(first ? 'an' : 'bn', t('分析人数', 'Total'), true)}
        </div>
        {invalid && (
          <small role="alert">
            {t(
              '请输入整数，分析人数为 1 至 10 亿，发生人数须在 0 和分析人数之间。',
              'Enter whole numbers. Total must be 1 to 1 billion. Events must be between zero and total.',
            )}
          </small>
        )}
      </fieldset>
    )
  }
  async function load(file?: File) {
    if (!file) return
    try {
      if (file.size > 12000) throw Error('Size')
      const fields = importDraft(await file.text())
      setForm(fields)
      alert(false)
      tell(t('已导入本地草稿。', 'Local draft imported.'))
    } catch {
      alert(true)
      tell(
        t(
          '请使用本工具导出的有效 JSON 草稿，大小不超过 12 KB。',
          'Use a valid JSON draft from this tool, up to 12 KB.',
        ),
      )
    }
  }
  const save = () => {
    if (!valid) return
    const a = document.createElement('a')
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ format: 'millelens-counts-v1', fields: form }, null, 2)], {
        type: 'application/json',
      }),
    )
    a.href = url
    a.download = 'MilleLens-counts.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return (
    <div className="page">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            <Calculator size={17} />
            {t('本地计算', 'Local calculation')}
          </div>
          <h1>{t('自建对照', 'Custom data')}</h1>
          <p>
            {t(
              '使用同一研究、同一观察期、同一事件的汇总人数。请勿输入病历信息。',
              'Use participant counts from the same study, period and event. No medical records.',
            )}
          </p>
        </div>
        <div className="actions">
          <label className="btn light file-input">
            <Import />
            {t('导入草稿', 'Import')}
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                void load(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          <button className="btn primary" onClick={save} disabled={!valid}>
            <Download />
            {t('保存草稿', 'Save draft')}
          </button>
        </div>
      </header>
      {message && (
        <div className="note" role={error ? 'alert' : 'status'}>
          {message}
        </div>
      )}
      <div className="compose-grid">
        <section className="panel entry">
          <h2>
            <TableProperties />
            {t('录入人数', 'Participant counts')}
          </h2>
          <button className="btn muted" aria-haspopup="dialog" onClick={() => open(true)}>
            <ScanText />
            {t('从摘要提取人数', 'Extract from text')}
          </button>
          <div className="entry-tools">
            <button
              className="text-btn"
              onClick={() => {
                setForm(fromStudy(study, index, lang))
                clear()
              }}
            >
              <RefreshCw />
              {t('载入 ', 'Load ')}
              {study.id}
            </button>
            <button
              className="text-btn"
              onClick={() => {
                setForm(emptyForm)
                clear()
              }}
            >
              {t('清空', 'Clear')}
            </button>
          </div>
          {field('outcome', t('观察结局', 'Outcome'))}
          {field('period', t('随访时间', 'Follow-up'))}
          {arm(true)}
          <button
            className="text-btn"
            onClick={() => {
              setForm({
                ...form,
                a: form.b,
                b: form.a,
                an: form.bn,
                bn: form.an,
                ae: form.be,
                be: form.ae,
              })
              clear()
            }}
          >
            <ArrowRightLeft />
            {t('交换两组', 'Swap groups')}
          </button>
          {arm(false)}
          {!labels &&
            form.a.trim() &&
            form.b.trim() &&
            !validLabels({ ...form, outcome: 'x', period: 'x' }) && (
              <small role="alert">
                {t('请使用不同的组名。', 'Please use distinct group names.')}
              </small>
            )}
          <small className="muted-text">
            <FileJson size={15} />
            {t(
              '仅在本页保留输入。离开前可将草稿保存到本地。',
              'Inputs last for this view. Save a local draft to keep them.',
            )}
          </small>
        </section>
        <div className="result-stack" aria-live="polite">
          {a && b && diff && labels ? (
            <>
              <div className="panel result">
                <AtlasField />
                <div className="eyebrow">{t('自填数据 · 未核实', 'User input · Unverified')}</div>
                <h2>{form.outcome}</h2>
                <strong>{deltaText}</strong>
                <p>
                  {form.b} vs {form.a} · {form.period}
                </p>
                <p className="equation">
                  ({fmt(b.events)} / {fmt(b.total)} − {fmt(a.events)} / {fmt(a.total)}) × 1,000 ≈{' '}
                  {Math.abs(diff.gap) > 0 && Math.abs(diff.gap) < 0.0005
                    ? diff.gap.toExponential(2)
                    : diff.gap.toFixed(3)}
                </p>
                <CopyButton text={explanation} label={t('复制对照摘要', 'Copy summary')} />
              </div>
              <Comparison
                groups={[
                  { arm: a, label: form.a },
                  { arm: b, label: form.b },
                ]}
                endpoint={form.outcome}
                rounding={diff.independentRounding}
              />
            </>
          ) : (
            <div className="panel empty">
              <h2>
                <TableProperties />
                {t('填写完整后显示对照', 'Enter valid counts to see the comparison')}
              </h2>
              <p>
                {t(
                  '例如，对照组有 200 人，其中 18 人发生事件。输入 18 和 200。',
                  'If 18 participants out of 200 had an event, enter 18 and 200.',
                )}
              </p>
            </div>
          )}
          <div className="note">
            <strong>
              <TriangleAlert size={17} />
              {t('只支持发生过事件的人数', 'Participant counts only')}
            </strong>
            {t(
              '请勿输入发生次数、百分比、HR 或人年率。图中每组换算为千人后取整，极少见的事件可能显示为 0，仍须查看实际人数。',
              'Do not enter recurrent event totals, percentages, HRs or rates per person-year. Rare events may round to zero in the diagram. Always check the original counts.',
            )}
          </div>
        </div>
      </div>
      {extract && (
        <Extract
          onClose={() => open(false)}
          transfer={(fields) => {
            setForm(fields)
            open(false)
            alert(false)
            tell(
              t(
                '已导入选定人数，组别与结局由你填写。请对照原文复核。',
                'Selected counts imported with your labels. Check them against the paper.',
              ),
            )
          }}
        />
      )}
    </div>
  )
}
