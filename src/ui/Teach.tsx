import { useState } from 'react'
import { ArrowRight, Eye, MessageCircleMore } from 'lucide-react'
import { summary } from '../core/stats.ts'
import { useSession } from './context.tsx'
import { Rationale } from './Evidence.tsx'
import { questions } from '../core/questions.ts'
export function Teach({ openCard }: { openCard: (i: number) => void }) {
  const { study: s, index, lang: l, t } = useSession()
  const [reveal, show] = useState(false)
  const [focus, choose] = useState(0)
  const [words, setWords] = useState('')
  const prompts = [
    [
      t('我说清了比较对象和时间', 'I named the groups and time frame'),
      s.period[l] + ' · ' + s.control[l] + ' vs ' + s.intervention[l],
    ],
    [
      t('我说清了同样一千人里的差异', 'I explained the same-denominator comparison'),
      summary(s, index, l),
    ],
    [t('我也提到了另一个结局', 'I also mentioned the other outcome'), summary(s, 1 - index, l)],
    [t('我能区分研究人群和个人预测', 'I separated group results from my own risk'), s.nuance[l]],
  ]
  return (
    <>
      <div className="eyebrow">
        {s.id} · {s.endpoints[index].name[l]}
      </div>
      <h2>{t('如果要讲给家人听，你会怎么说？', 'How would you explain it to a relative?')}</h2>
      <p>
        {t(
          '试着用自己的话讲讲，两组人在多长时间里有什么不同。可以直接说出来，也可以写下几句。',
          'In your own words, what was different between the two groups, and over how long? Say it aloud or jot it down.',
        )}
      </p>
      <label htmlFor="retell" className="muted-text">
        {t(
          '可选 · 内容不保存，请勿填写病历或身份信息',
          'Optional · Not saved. No personal or medical details.',
        )}
      </label>
      <textarea
        id="retell"
        rows={3}
        maxLength={600}
        spellCheck={false}
        autoComplete="off"
        value={words}
        onChange={(e) => setWords(e.target.value)}
        placeholder={t('我听到的是，在这项研究中……', 'What I heard about this study was…')}
      />
      {!reveal ? (
        <button className="btn primary" onClick={() => show(true)}>
          <Eye />
          {t('对照讲解要点', 'Review key points')}
        </button>
      ) : (
        <>
          <h3>
            <MessageCircleMore size={18} />
            {t('自我核对', 'Check your explanation')}
          </h3>
          <div className="rubric">
            {prompts.map(([label, body]) => (
              <label key={label}>
                <input type="checkbox" />
                <span>
                  <b>{label}</b>
                  <small>{body}</small>
                </span>
              </label>
            ))}
          </div>
          <Rationale />
          <label htmlFor="next">{t('想和医生继续讨论', 'What I want to discuss')}</label>
          <select id="next" value={focus} onChange={(e) => choose(+e.target.value)}>
            {questions.map((q, i) => (
              <option value={i} key={i}>
                {q[l]}
              </option>
            ))}
          </select>
          <button className="btn primary" onClick={() => openCard(focus)}>
            {t('把问题放到沟通卡上', 'Add question to card')}
            <ArrowRight />
          </button>
        </>
      )}
    </>
  )
}
