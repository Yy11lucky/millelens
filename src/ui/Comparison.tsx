import { memo, useState } from 'react'
import { Calculator, Info } from 'lucide-react'
import type { Arm } from '../core/evidence.ts'
import { dots, fraction, fmt } from '../core/stats.ts'
import { useSession } from './context.tsx'

type Group = { arm: Arm; label: string }
type Props = { groups: [Group, Group]; onMath?: () => void; rounding?: boolean; endpoint?: string }

const points = Array.from({ length: 1000 }, (_, i) => {
  // Ten 10x10 clusters provide visible hundreds without a thousand elements.
  const x = 5 + (Math.floor(i / 100) % 5) * 111 + (i % 10) * 10
  const y = 5 + Math.floor(i / 500) * 111 + Math.floor((i % 100) / 10) * 10
  return 'M' + x + ' ' + y + 'h.001'
})

export function FrequencyMark() {
  return (
    <svg
      className="frequency-mark"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={3 + (i % 3) * 7}
          cy={3 + Math.floor(i / 3) * 7}
          r={2.12}
          opacity={i < 5 ? 1 : 0.45}
        />
      ))}
    </svg>
  )
}

const DotArray = memo(function DotArray({ n, inverse }: { n: number; inverse: boolean }) {
  return (
    <svg
      viewBox="0 0 544 211"
      className="array"
      aria-hidden="true"
      data-active={inverse ? 1000 - n : n}
      fill="none"
      strokeLinecap="round"
    >
      <path d={points.slice(0, n).join('')} className={inverse ? 'passive' : 'active'} />
      <path d={points.slice(n).join('')} className={inverse ? 'active' : 'passive'} />
    </svg>
  )
})

export function Comparison({ groups, onMath, rounding, endpoint }: Props) {
  const { t } = useSession()
  const [inverse, setInverse] = useState(false)
  const yes = t('发生该事件', 'Event recorded')
  const no = t('未记录该事件', 'No event recorded')
  const selected = inverse ? no : yes
  return (
    <section className="panel compare" aria-label={t('千人对照图', 'Per 1,000 comparison')}>
      <div className="panel-title">
        <h2>
          <FrequencyMark />
          {t('千人对照', 'Per 1,000')}
        </h2>
        <div className="frame" role="group" aria-label={t('显示角度', 'Framing')}>
          <button aria-pressed={!inverse} onClick={() => setInverse(false)}>
            {t('发生', 'Events')}
          </button>
          <button aria-pressed={inverse} onClick={() => setInverse(true)}>
            {t('未发生', 'No events')}
          </button>
        </div>
      </div>
      {endpoint && (
        <div className="compare-sub">
          {endpoint}
          <i /> {t('每个点代表 1 人', 'One dot per person')}
        </div>
      )}
      <div className="groups" aria-live="polite" aria-atomic="true">
        {groups.map(({ label, arm }, i) => {
          const count = dots(arm)
          const shown = inverse ? 1000 - count : count
          const displayed = inverse ? { ...arm, events: arm.total - arm.events } : arm
          return (
            <div className={'arm arm-' + i} key={i}>
              <div className="arm-title">
                <span className="dot" />
                {label}
              </div>
              <div className="amount">
                <strong>{fmt(shown)}</strong>
                <span>/ 1,000{t(' 人', '')}</span>
                <b>{(shown / 10).toFixed(1)}%</b>
              </div>
              <span className="sr">{selected}</span>
              <DotArray n={count} inverse={inverse} />
              <div className="original">
                <span>{inverse ? t('未记录', 'Not recorded') : t('实际发生', 'Observed')}</span>
                <strong>{fraction(displayed)}</strong>
              </div>
            </div>
          )
        })}
      </div>
      <div className="compare-bottom">
        <div className="legend">
          <span className="split-dot" />
          {selected}
          <span className="gray-dot" />
          {inverse ? yes : no}
        </div>
        {onMath && (
          <button className="text-btn" onClick={onMath}>
            <Calculator />
            {t('计算过程', 'View math')}
          </button>
        )}
      </div>
      {inverse && (
        <p className="rounding">
          <Info />
          {t(
            '图中高亮的是未记录该事件的人。没有记录不保证完成随访，也不代表未来没有风险。',
            'The colored dots show people without a recorded event. Follow-up may be incomplete, and future risk remains unknown.',
          )}
        </p>
      )}
      {rounding && (
        <p className="rounding">
          <Info />
          {t(
            '每组人数和两组差值分别从原始比例取整，直接相减会差 1 人。',
            'Each group and the difference are rounded independently. Subtracting the rounded counts differs by one.',
          )}
        </p>
      )}
    </section>
  )
}
