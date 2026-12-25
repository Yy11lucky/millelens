import { useState, useEffect } from 'react'
import {
  ChevronDown,
  Download,
  Printer,
  MessageCircleQuestion,
  QrCode,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { questions } from '../core/questions.ts'
import { useSession } from './context.tsx'
import { drawCard } from './cardDrawing.ts'
import { posters } from '../scene/plates.ts'
import { summary, fraction, delta, fmt } from '../core/stats.ts'
import { CopyButton } from './Shared.tsx'
import './card.css'

export function Card({ initial }: { initial: number }) {
  const { study: s, t, lang: l } = useSession()
  const [question, choose] = useState(initial)
  const [url, setUrl] = useState('')
  const [failed, fail] = useState(false)
  const [expanded, expand] = useState(false)
  useEffect(() => {
    let alive = true
    setUrl('')
    fail(false)
    void drawCard(s, l, question, posters[s.organ])
      .then((src) => {
        if (alive) setUrl(src)
      })
      .catch(() => {
        if (alive) fail(true)
      })
    return () => {
      alive = false
    }
  }, [s, l, question])
  const description = [
    s.id,
    s.intervention[l] + ' vs ' + s.control[l] + ' · ' + fmt(s.n) + t(' 人入组', ' enrolled'),
    s.population[l],
    ...s.endpoints.flatMap((e, i) => [
      summary(s, i, l),
      t('干预组与对照组相比，', 'Intervention vs comparator · ') + delta(e, l),
      e.definition[l],
      s.control[l] +
        ' ' +
        fraction(e.control) +
        ' · ' +
        s.intervention[l] +
        ' ' +
        fraction(e.intervention),
    ]),
    t(
      '各组人数与差值分别取整。两种结局不能相减。',
      'Groups and differences are rounded separately. Do not subtract these outcomes.',
    ),
    questions[question][l],
    t('观察数据不能指导个人用药。', 'Not a personal treatment recommendation.'),
    'https://doi.org/' + s.doi,
  ].join('\n')
  return (
    <>
      <section className="card-settings">
        <div className="card-intro">
          <span className="eyebrow">
            {s.id} · {s.journal} {s.year}
          </span>
          <h3>{t('准备一张就诊沟通卡', 'Prepare for your visit')}</h3>
          <p>
            {t(
              '同一张卡上保留两项结局、研究人群、随访时间和你选的问题。',
              'Keep your question, both outcomes, the study population and follow-up together on one page.',
            )}
          </p>
        </div>
        <label htmlFor="card-topic">
          <MessageCircleQuestion size={17} />
          {t('想和医生讨论的问题', 'Discussion question')}
        </label>
        <div className="card-choice">
          <span aria-hidden="true">{questions[question][l]}</span>
          <ChevronDown aria-hidden="true" size={17} />
          <select id="card-topic" value={question} onChange={(e) => choose(+e.target.value)}>
            {questions.map((q, i) => (
              <option key={i} value={i}>
                {q[l]}
              </option>
            ))}
          </select>
        </div>
        <div className="card-actions">
          {url && (
            <>
              <a
                className="btn primary"
                download={'MilleLens-' + s.id + '-' + l + '.png'}
                href={url}
              >
                <Download />
                {t('保存图片', 'Save PNG')}
              </a>
              <button className="btn light" onClick={() => window.print()}>
                <Printer />
                {t('打印 / PDF', 'Print / PDF')}
              </button>
            </>
          )}
          <CopyButton label={t('复制文字', 'Copy text')} text={description} />
        </div>
        <p className="card-help">
          <QrCode size={17} />
          {t(
            '二维码只含论文网址，扫码阅读需要联网。复述内容不会写入卡片。',
            'The QR code opens the paper online. It contains only its public URL. Your notes stay off the card.',
          )}
        </p>
        {url && (
          <button
            className="text-btn size-toggle"
            aria-pressed={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <ZoomOut /> : <ZoomIn />}
            {expanded ? t('查看整张卡', 'Fit preview') : t('放大预览', 'Enlarge preview')}
          </button>
        )}
      </section>
      {failed ? (
        <p role="alert">
          {t(
            '当前环境无法生成图片，可以复制文字版。',
            'Image unavailable. Copy the text version instead.',
          )}
        </p>
      ) : url ? (
        <img
          className={'generated-card' + (expanded ? ' enlarged' : '')}
          src={url}
          alt={description}
        />
      ) : (
        <p role="status">{t('正在制卡…', 'Preparing card…')}</p>
      )}
    </>
  )
}
