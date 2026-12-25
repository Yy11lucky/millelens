import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  X,
  Activity,
  ShieldPlus,
  MessagesSquare,
  Share2,
  RotateCcw,
  Clock3,
} from 'lucide-react'
import { useSession } from './context.tsx'
import { Comparison } from './Comparison.tsx'
import { Brand } from './Shared.tsx'
import { posters } from '../scene/plates.ts'
import { AtlasField } from '../scene/AtlasField.tsx'
import { compare, delta } from '../core/stats.ts'

export function Present() {
  const { study: s, lang: l, t, show } = useSession()
  const [step, setStep] = useState(0)
  const menu = useRef<HTMLDivElement>(null)
  const slide = useRef<HTMLDivElement>(null)
  const labels = [
    t('主要结局', 'Primary outcome'),
    t('安全性结局', 'Safety outcome'),
    t('一起讨论', 'Discussion'),
  ]
  const e = s.endpoints[step]
  const icons = [Activity, ShieldPlus, MessagesSquare]
  const Icon = icons[step]
  useEffect(() => {
    const move = (ev: KeyboardEvent) => {
      if (ev.altKey || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.defaultPrevented) return
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return
      ev.preventDefault()
      setStep((i) =>
        ev.key === 'Home'
          ? 0
          : ev.key === 'End'
            ? 2
            : Math.min(2, Math.max(0, i + (ev.key === 'ArrowLeft' ? -1 : 1))),
      )
    }
    document.addEventListener('keydown', move)
    return () => document.removeEventListener('keydown', move)
  }, [])
  useEffect(() => {
    slide.current?.scrollTo(0, 0)
    const nav = menu.current
    if (nav?.contains(document.activeElement)) {
      nav.querySelector<HTMLButtonElement>('[aria-current]')?.focus({ preventScroll: true })
    }
  }, [step])
  return (
    <div className={'theatre organ-' + s.organ} data-slide={step}>
      <AtlasField />
      <div className="talk-bar">
        <Brand />
        <div
          ref={menu}
          className="talk-menu"
          role="group"
          aria-label={t('讲解步骤', 'Presentation steps')}
        >
          {labels.map((label, i) => (
            <button
              key={label}
              aria-current={step === i ? 'step' : undefined}
              onClick={() => setStep(i)}
            >
              <span>0{i + 1}</span>
              {label}
            </button>
          ))}
        </div>
        <button
          className="icon exit-talk"
          aria-label={t('退出讲解', 'Exit presentation')}
          onClick={() => show(null)}
        >
          <X />
        </button>
      </div>
      <div
        ref={slide}
        className="slide-scroll"
        tabIndex={0}
        role="region"
        aria-label={labels[step]}
      >
        <div key={step} className="slide-content">
          <div className="slide-intro" aria-live="polite" aria-atomic="true">
            <div className="talk-study">
              <Icon size={20} />
              {s.id} · {labels[step]}
            </div>
            <h2>{e ? e.name[l] : t('两个结局，如何取舍？', 'What matters most to you?')}</h2>
            {e && <strong className="talk-gap">{delta(e, l)}</strong>}
            <p className="talk-vs">
              {s.intervention[l]}
              {t('组与', ' vs ')}
              {s.control[l]}
              {t('组相比', '')}
            </p>
            <div className="talk-period">
              <Clock3 size={17} />
              {s.period[l]}
            </div>
            <p className="talk-cohort">{s.cohort[l]}</p>
            <small className="short-limit">
              {t('群体数据，不能预测个人结果', 'Group data cannot predict individual outcomes')}
            </small>
          </div>
          {e ? (
            <div className="talk-figure">
              <Comparison
                endpoint={e.name[l]}
                groups={[
                  { arm: e.control, label: s.control[l] },
                  { arm: e.intervention, label: s.intervention[l] },
                ]}
                rounding={compare(e).independentRounding}
              />
              <p className="slide-note">{e.definition[l]}</p>
            </div>
          ) : (
            <div className="discussion">
              <img alt="" src={posters[s.organ]} />
              {s.endpoints.map((ep, i) => (
                <div className="talk-row" key={i}>
                  <small>{labels[i]}</small>
                  <h3>{ep.name[l]}</h3>
                  <strong>{delta(ep, l)}</strong>
                </div>
              ))}
              <p>
                {t(
                  '两类事件的严重程度不同，同一个人也可能两者都经历。不能把这两个差值相减。',
                  'These outcomes can overlap and differ in severity. Their differences cannot be subtracted.',
                )}
              </p>
              <div className="ask">
                <MessagesSquare size={23} />
                {t(
                  '你更在意哪一种结果？还想了解什么？',
                  'Which outcome concerns you more? What else would you like to know?',
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="talk-controls">
        <span className="talk-source">
          {s.journal} {s.year} ·{' '}
          {t('群体数据，不能预测个人结果', 'Group data cannot predict individual outcomes')}
        </span>
        <div className="talk-pager">
          <button
            className="icon prev-step"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
            aria-label={t('上一步', 'Previous step')}
          >
            <ArrowLeft />
          </button>
          <span>{step + 1} / 3</span>
          {step === 2 ? (
            <button
              className="icon"
              onClick={() => setStep(0)}
              aria-label={t('重新讲解', 'Restart')}
            >
              <RotateCcw />
            </button>
          ) : (
            <button
              className="icon next-step"
              aria-label={t('下一步', 'Next step')}
              onClick={() => setStep(step + 1)}
            >
              <ArrowRight />
            </button>
          )}
        </div>
        <button className="btn" onClick={() => show('card')}>
          <Share2 />
          {t('沟通卡', 'Study card')}
        </button>
      </div>
    </div>
  )
}
