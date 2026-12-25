import {
  Activity,
  ArrowUpRight,
  BookOpenText,
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileSearch,
  MessageCircleMore,
  ShieldPlus,
  UsersRound,
  Layers3,
  Scale,
  MoveRight,
} from 'lucide-react'
import { FieldSelect } from './Shared.tsx'
import { useSession, type Index } from './context.tsx'
import { compare, fmt } from '../core/stats.ts'
import { Anatomy } from '../scene/Anatomy.tsx'
import { AtlasField } from '../scene/AtlasField.tsx'
import { Comparison } from './Comparison.tsx'

export function Read() {
  const { study: s, index, lang, t, go, show } = useSession()
  const e = s.endpoints[index]
  const stat = compare(e)
  const more = stat.lower ? t('少', 'fewer') : t('多', 'more')
  return (
    <>
      <section className={'hero organ-' + s.organ}>
        <AtlasField />
        <div className="hero-content">
          <div className="hero-kicker">
            <FieldSelect />
            <span>{s.topic[lang]}</span>
            <i />
            <span>
              {s.journal} {s.year}
            </span>
          </div>
          <div aria-live="polite">
            <h1>
              {e.name[lang]}{' '}
              <button
                className="info"
                aria-label={t('结局定义', 'Outcome definition')}
                onClick={() => show('definition')}
              >
                <CircleHelp size={20} />
              </button>
            </h1>
            <div className={'difference ' + (stat.lower ? '' : 'caution')}>
              {lang === 'zh' ? (
                <>
                  <span>每千人约{more}</span>
                  <strong>{stat.count}</strong>
                  <span>人</span>
                </>
              ) : (
                <>
                  <strong>{stat.count}</strong>
                  <span>{more} per 1,000</span>
                </>
              )}
            </div>
            <p className="contrast">
              {s.intervention[lang]}
              {t('组与', ' vs ')}
              {s.control[lang]}
              {t('组相比', '')}
            </p>
            <p className="cohort">{s.cohort[lang]}</p>
            <div className="numbers">
              <span>
                <Clock3 />
                {s.period[lang]}
              </span>
              <i />
              <span>
                <UsersRound />
                {fmt(s.n)} {t('人入组', 'enrolled')}
              </span>
            </div>
          </div>
          <div className="hero-actions">
            <button className="btn primary" onClick={() => show('evidence')}>
              <BookOpenText />
              {t('查看证据', 'View evidence')}
            </button>
            <button className="btn light" onClick={() => show('repeat')}>
              <MessageCircleMore />
              {t('复述练习', 'Teach-back')}
            </button>
          </div>
        </div>
        <Anatomy key={s.id} organ={s.organ} />
      </section>
      <div className="dashboard">
        <Comparison
          groups={[
            { label: s.control[lang], arm: e.control },
            { label: s.intervention[lang], arm: e.intervention },
          ]}
          onMath={() => show('evidence')}
          rounding={stat.independentRounding}
          endpoint={e.name[lang]}
        />
        <section className="panel related">
          <div className="panel-title">
            <h2>
              <Layers3 />
              {t('研究结局', 'Study outcomes')}
            </h2>
            <span className="foot-label">{t('每千人差异', 'Per 1,000')}</span>
          </div>
          <div className="endpoint-scroller">
            {s.endpoints.map((ep, i) => {
              const { lower, count } = compare(ep)
              return (
                <button
                  key={i}
                  className={'end-choice type-' + i}
                  aria-pressed={index === i}
                  onClick={() => go('read', s, i as Index)}
                >
                  <span className="tile-icon">{i === 0 ? <Activity /> : <ShieldPlus />}</span>
                  <span className="ep-text">
                    <span>
                      {i === 0
                        ? t('主要结局', 'Primary outcome')
                        : t('安全性结局', 'Safety outcome')}
                    </span>
                    <b>{ep.name[lang]}</b>
                  </span>
                  <span className="ep-delta">
                    {lang === 'zh' ? (
                      <>
                        {lower ? '约少' : '约多'} <strong>{count}</strong> 人
                      </>
                    ) : (
                      <>
                        <strong>{count}</strong> {lower ? 'fewer' : 'more'}
                      </>
                    )}
                  </span>
                  <span className="sr">{t('，每千人', ' per 1,000')}</span>
                  {i === index ? (
                    <CheckCircle2 className="check-icon" />
                  ) : (
                    <ChevronRight className="small-arrow" />
                  )}
                </button>
              )
            })}
          </div>
          <div className="tradeoff">
            <h3>
              <Scale size={17} />
              {t('这两个数字可以相减吗？', 'Can these differences be subtracted?')}
            </h3>
            <p>
              {t(
                '两种结局严重程度不同，也可能发生在同一个人身上。请分别讨论，不能抵消。',
                'The outcomes differ in severity and can overlap in one person. Consider each separately.',
              )}
            </p>
          </div>
        </section>
      </div>
      <section className="panel details">
        <div>
          <h2>
            <UsersRound />
            {t('研究纳入了谁', 'Who took part')}
          </h2>
          <p>{s.population[lang]}</p>
          <p>{s.nuance[lang]}</p>
          <button className="text-btn" onClick={() => show('evidence')}>
            {t('查看研究设计和出处', 'Study details and sources')}
            <MoveRight />
          </button>
        </div>
        <div>
          <h2>
            <FileSearch />
            {t('怎样准确地转述', 'Reporting this finding')}
          </h2>
          <p>{e.definition[lang]}</p>
          <p>{e.context[lang]}</p>
          <button className="text-btn" onClick={() => go('check')}>
            {t('核查一句话', 'Check a statement')}
            <ArrowUpRight />
          </button>
        </div>
      </section>
    </>
  )
}
