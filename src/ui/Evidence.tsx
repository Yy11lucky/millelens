import {
  Check,
  Equal,
  ArrowUpRight,
  Target,
  BookOpen,
  Scale,
  Lightbulb,
  Clock3,
  UsersRound,
  BookOpenText,
} from 'lucide-react'
import { useSession } from './context.tsx'
import { StudyLinks, CopyButton } from './Shared.tsx'
import type { Endpoint } from '../core/evidence.ts'
import { compare, observed, fmt, fraction, rate, summary, delta, dots } from '../core/stats.ts'

export function Definition() {
  const { study: s, index, t, lang, show } = useSession()
  const e = s.endpoints[index]
  return (
    <>
      <p className="eyebrow">
        {s.id} · {index ? t('安全性', 'Safety') : t('主要结局', 'Primary outcome')}
      </p>
      <h2>{e.name[lang]}</h2>
      <p>{e.definition[lang]}</p>
      <div className="note">{e.context[lang]}</div>
      <button className="btn primary" onClick={() => show('evidence')}>
        {t('查看证据', 'View evidence')}
        <ArrowUpRight />
      </button>
    </>
  )
}

// Reciprocal limits put the null value at the center. Expand symmetrically
// if a future study's confidence limits fall outside the current range.
function HazardPlot({ values }: { values: NonNullable<Endpoint['hazard']> }) {
  const { t, study: s, lang } = useSession()
  const [estimate, lo, hi] = values
  const extent = Math.ceil(Math.max(5, 1 / lo, hi))
  const position = (x: number) => 50 + (50 * Math.log(x)) / Math.log(extent)
  const ticks = [1 / extent, 0.5, 1, 2, extent]
  return (
    <figure className="hr-panel">
      <figcaption>
        <h3>{t('原文风险比', 'Published hazard ratio')}</h3>
        <span>
          <strong>HR {estimate.toFixed(2)}</strong>{' '}
          <span>
            95% CI {lo.toFixed(2)}–{hi.toFixed(2)}
          </span>
        </span>
      </figcaption>
      <div className="hr-comparison">
        {s.intervention[lang]} vs {s.control[lang]}
      </div>
      <div className="hr-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span
            key={tick}
            className={tick === 1 ? 'hr-tick hr-null' : 'hr-tick'}
            style={{ left: position(tick) + '%' }}
          >
            <span>{Number(tick.toPrecision(3))}</span>
          </span>
        ))}
        <i
          className="hr-interval"
          style={{ left: position(lo) + '%', width: position(hi) - position(lo) + '%' }}
        />
        <i className="hr-estimate" style={{ left: position(estimate) + '%' }} />
      </div>
      <small className="hr-key">
        {t(
          '对数刻度 · 虚线表示无差异（HR = 1）',
          'Log scale. The dashed line marks no difference (HR = 1).',
        )}
      </small>
      <p>
        {t(
          'HR 比较随访中两组尚未发生该事件者的瞬时发生风险。方块表示 HR 估计值，横线表示其 95% 置信区间，不能套用到每千人的差值上。',
          'The HR compares instantaneous hazards among participants still at risk. The square marks the HR estimate. The line shows its 95% confidence interval, which does not apply to the difference per 1,000.',
        )}
      </p>
    </figure>
  )
}

export function Evidence() {
  const { study: s, index, lang: l, t } = useSession()
  const e = s.endpoints[index]
  const difference = compare(e)
  const a = (observed(e.control) * 1000).toFixed(2)
  const b = (observed(e.intervention) * 1000).toFixed(2)
  const gap = Math.abs(difference.gap).toFixed(2)
  const roundedGap = Math.abs(dots(e.control) - dots(e.intervention))
  const hr = e.hazard
  const arms = [
    [s.control, e.control],
    [s.intervention, e.intervention],
  ] as const
  return (
    <>
      <div className="evidence-title">
        <div className="eyebrow">
          <b>{s.id}</b> {e.locator[l]}
        </div>
        <h2>{e.name[l]}</h2>
        <p>{e.definition[l]}</p>
      </div>
      <div className="study-label">
        <span>
          <Clock3 />
          {s.period[l]}
        </span>
        <span>
          <UsersRound />
          {fmt(s.n)} {t('人入组', 'enrolled')}
        </span>
      </div>
      <div className="math-box">
        {arms.map(([name, arm]) => (
          <div className="math-row" key={name.en}>
            <span>
              <strong>{name[l]}</strong>
              <small>
                {fraction(arm)} {t('人', '')} · {rate(arm)}
              </small>
            </span>
            <span>
              <b>{(observed(arm) * 1000).toFixed(2)}</b> / 1,000
            </span>
          </div>
        ))}
        <div className="math-total">
          <h3>{delta(e, l)}</h3>
          <span>{t('干预组减去对照组', 'Intervention minus comparator')}</span>
          <small>
            ({e.intervention.events} / {e.intervention.total} − {e.control.events} /{' '}
            {e.control.total}) × 1,000 ≈ {difference.gap > 0 ? '+' : ''}
            {difference.gap.toFixed(2)}
          </small>
        </div>
      </div>
      <p className="math-note">
        {t(
          '实际发生人数除以各组分析人数，再换算到每千人。差值单独取整。观察比例未校正随访长短或删失，不能当作个人预测。',
          'Each count is divided by its analysis population and scaled to 1,000. The difference is rounded separately. Observed proportions do not adjust for censoring or follow-up duration and cannot predict individual outcomes.',
        )}
      </p>
      {difference.independentRounding && (
        <div className="note">
          {t(
            '这里约为 ' +
              a +
              ' 和 ' +
              b +
              '，两者相差约 ' +
              gap +
              '。两组各自取整后相差 ' +
              roundedGap +
              ' 人，原始差值取整为 ' +
              difference.rounded +
              ' 人。',
            'The two values are about ' +
              a +
              ' and ' +
              b +
              ', a gap of about ' +
              gap +
              '. Rounding each group first gives a difference of ' +
              roundedGap +
              '. The original gap rounds to ' +
              difference.rounded +
              '.',
          )}
        </div>
      )}
      {hr ? (
        <HazardPlot values={hr} />
      ) : (
        <div className="note">
          {t(
            '该行只展示报告的观察比例。没有用主要结局的 HR 估算安全性。',
            'Only the observed proportions are presented here. The primary outcome HR is not used to estimate safety.',
          )}
        </div>
      )}
      <section className="evidence-context">
        <h3>
          <Target />
          {t('研究人群与限制', 'Who was studied')}
        </h3>
        <p>
          {s.population[l]} {s.nuance[l]}
        </p>
        <p>{e.context[l]}</p>
      </section>
      <div className="cite">
        <h3>
          <BookOpenText />
          {t('原始文献', 'Original publication')}
        </h3>
        <b lang="en">{s.title}</b>
        <small>
          {s.journal} {s.year} · DOI {s.doi}
        </small>
        <StudyLinks s={s} />
      </div>
      <CopyButton
        text={
          summary(s, index, l) +
          ' ' +
          s.population[l] +
          ' ' +
          e.context[l] +
          ' ' +
          s.title +
          ' https://doi.org/' +
          s.doi
        }
        label={t('复制带出处的摘要', 'Copy cited summary')}
      />
    </>
  )
}

export function Methods() {
  const { t } = useSession()
  return (
    <>
      <h2>
        <BookOpen />
        {t('比较的是怎样的数字', 'What we compare')}
      </h2>
      <p>
        {t(
          '千人镜整理了三项随机试验主论文中的公开汇总计数，供医患沟通和研究教学。每幅图只比较同一试验、同一结局的两组。',
          'MilleLens uses published counts from three randomized trials for education and discussion. Each diagram compares two arms for one outcome in the same study.',
        )}
      </p>
      <h3>
        <Equal />
        {t('固定分母，同时看两面', 'Same denominator, both frames')}
      </h3>
      <p>
        {t(
          '每幅图按 1,000 人显示。亮点是选中状态。未记录某事件不等于完成全部随访或今后没有风险。两幅图中的点不代表一一配对的人。',
          'Each grid shows 1,000 people. Colored dots indicate the selected state. Absence of a recorded event does not guarantee complete follow-up or zero future risk. The grids are not matched person by person.',
        )}
      </p>
      <h3>
        <Scale />
        {t('不混用统计量', 'Different measures')}
      </h3>
      <p>
        {t(
          '观察比例与固定时点的累积风险、每人年发生率、HR 是不同的统计量。图中差值仅描述两组原始比例，未进行生存分析或因果推断。不要由此直接反推治疗所需人数。',
          'Crude proportions, time-specific cumulative risks, rates per person-year and hazard ratios differ. Displayed differences are descriptive. They are not survival analyses or causal estimates and should not be inverted for an NNT.',
        )}
      </p>
      <h3>
        <Target />
        {t('人群和临床边界', 'Scope')}
      </h3>
      <p>
        {t(
          '只选取部分结局，未覆盖全部获益、风险或替代方案。未经临床验证，不能作为用药、诊断或治疗决策依据。仿真图由 AI 生成，三维模型由程序生成。两者均未使用患者数据，解剖细节可能有偏差。',
          'Only selected outcomes are shown. This is not a complete assessment of benefits, risks or alternatives. It has not been clinically validated. Do not use it to diagnose, prescribe or direct treatment. AI-generated illustrations and procedural 3D models use no patient data. Anatomical details may vary.',
        )}
      </p>
      <h3>
        <Check />
        {t('隐私与参考资料', 'Privacy & references')}
      </h3>
      <p>
        {t(
          '计算、表述核查、制卡均在设备内完成。输入不上传、不写入浏览器长期存储。请勿输入任何病历或身份信息。打开参考文献会前往外部网站。',
          'Calculations, claim checks and card creation run on this device. Inputs are not sent or saved to persistent browser storage. Do not enter clinical records or identifiers. References open external sites.',
        )}
      </p>
      <div className="sources">
        <a
          href="https://www.nice.org.uk/guidance/ng197/resources/shared-decision-making.pdf-66142087186885#page=15"
          target="_blank"
          rel="noreferrer"
        >
          NICE NG197 §1.4 ↗
        </a>
        <a
          href="https://www.ahrq.gov/teamstepps-program/curriculum/communication/tools/teachback.html"
          target="_blank"
          rel="noreferrer"
        >
          AHRQ Teach-back ↗
        </a>
        <a href="https://doi.org/10.1016/j.jacc.2015.10.014" target="_blank" rel="noreferrer">
          Pocock et al. ↗
        </a>
      </div>
      <small className="muted-text">
        MilleLens 1.1 · MIT · {t('研究教育原型', 'Educational prototype')}
      </small>
    </>
  )
}

export function Rationale() {
  const { t } = useSession()
  return (
    <div className="note">
      <strong>
        <Lightbulb size={18} /> {t('把选择带回诊室', 'Bring the question back')}
      </strong>
      {t(
        '想一想自己最关心的结局。不同结局的数值不能直接相减，也不能代替个人的判断。',
        'Consider which outcome matters to you. The two quantities do not cancel each other out or determine a personal decision.',
      )}
    </div>
  )
}
