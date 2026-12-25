import { useState } from 'react'
import {
  ArrowRight,
  Search,
  BookMarked,
  X,
  Clock3,
  UsersRound,
  ShieldPlus,
  Activity,
} from 'lucide-react'
import { studies } from '../core/evidence.ts'
import { delta, fmt } from '../core/stats.ts'
import { useSession } from './context.tsx'
import { StudyLinks } from './Shared.tsx'
import { posters } from '../scene/plates.ts'
import { AtlasField } from '../scene/AtlasField.tsx'

export function Library() {
  const { t, go, lang: l } = useSession()
  const [query, search] = useState('')
  const filtered = studies.filter((s) => {
    const tokens = [
      s.id,
      s.doi,
      s.pmid,
      s.title,
      s.nct,
      s.year,
      ...[
        s.population,
        s.intervention,
        s.control,
        s.topic,
        ...s.endpoints.map((e) => e.name),
      ].flatMap(Object.values),
    ]
    const h = tokens.join(' ').toLowerCase()
    return query
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => h.includes(word))
  })
  return (
    <div className="page">
      <header className="page-heading">
        <div>
          <div className="eyebrow">
            <BookMarked size={17} />
            {t('随机对照试验', 'Randomized trials')}
          </div>
          <h1>{t('证据库', 'Evidence library')}</h1>
          <p>
            {t(
              '按研究分别阅读，避免把不同人群和观察期的数字放在一起排名。',
              'Read one study at a time. Populations and time frames differ across trials.',
            )}
          </p>
        </div>
        <div className="search">
          <Search size={18} />
          <input
            aria-label={t('搜索研究', 'Search studies')}
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder={t('疾病、药物、研究名或 PMID', 'Condition, drug, trial or PMID')}
          />
          {query && (
            <button
              aria-label={t('清空搜索', 'Clear search')}
              className="icon"
              onClick={() => search('')}
            >
              <X />
            </button>
          )}
        </div>
      </header>
      <div className="books">
        {filtered.map((s) => (
          <article className="panel book" key={s.id} aria-label={s.id}>
            <div className={'cover cover-' + s.organ}>
              <AtlasField />
              <i className="cover-orbit" aria-hidden="true" />
              <img alt="" src={posters[s.organ]} />
              <span>{s.topic[l]}</span>
            </div>
            <div className="book-details">
              <div className="book-head">
                <h2>{s.id}</h2>
                <span>
                  {s.journal} · {s.year}
                </span>
              </div>
              <p className="book-question">{s.question[l]}</p>
              <p className="book-arms">
                {s.intervention[l]} vs {s.control[l]}
              </p>
              <small className="study-meta">
                <span>
                  <UsersRound size={15} />
                  {fmt(s.n)} {t('人', 'enrolled')}
                </span>
                <span>
                  <Clock3 size={15} />
                  {s.period[l]}
                </span>
              </small>
              <div className="book-numbers">
                {s.endpoints.map((e, i) => (
                  <div key={i}>
                    <span>
                      {i === 0 ? <Activity size={16} /> : <ShieldPlus size={16} />}
                      {e.name[l]}
                    </span>
                    <b>{delta(e, l)}</b>
                  </div>
                ))}
              </div>
              <div className="book-end">
                <button className="btn primary" onClick={() => go('read', s, 0)}>
                  {t('解读', 'Explore')} {s.id}
                  <ArrowRight />
                </button>
                <StudyLinks s={s} />
              </div>
            </div>
          </article>
        ))}
      </div>
      <div role="status">
        {!filtered.length && (
          <div className="panel empty">
            <h2>{t('没有找到相关试验', 'No matching study')}</h2>
            <p>
              {t(
                '当前收录 SELECT、DAPA-CKD 和 POINT 三项研究。可用自建对照检查其他汇总数据。',
                'This edition covers SELECT, DAPA-CKD and POINT. For other counts, try custom data.',
              )}
            </p>
            <div className="actions">
              <button className="btn light" onClick={() => search('')}>
                {t('显示全部', 'Show all')}
              </button>
              <button className="btn primary" onClick={() => go('compose')}>
                {t('自建对照', 'Custom data')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
