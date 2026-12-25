import { useState, useEffect } from 'react'
import {
  BookMarked,
  PanelsTopLeft,
  Calculator,
  ClipboardCheck,
  Languages,
  Presentation,
  Share2,
  CircleHelp,
} from 'lucide-react'
import { byId, type Study, type Lang } from './core/evidence.ts'
import { SessionContext, type Session, type Page, type Index, type Sheet } from './ui/context.tsx'
import { Brand, SheetFrame, StudyMenu } from './ui/Shared.tsx'
import { AtlasViewer } from './scene/Anatomy.tsx'
import { Read } from './ui/Read.tsx'
import { Present } from './ui/Present.tsx'
import { OrganView } from './scene/OrganView.tsx'
import { Definition, Evidence, Methods } from './ui/Evidence.tsx'
import { Teach } from './ui/Teach.tsx'
import { Card } from './ui/Card.tsx'
import { Library } from './ui/Library.tsx'
import { Compose } from './ui/Compose.tsx'
import { Check } from './ui/Check.tsx'

const pages: Page[] = ['read', 'check', 'library', 'compose']
function readAddress() {
  const [key, id, out, l] = location.hash.slice(1).split('/')
  const page = pages.includes(key as Page) ? (key as Page) : 'read'
  return {
    page,
    study: byId(id),
    index: (out === 'safety' ? 1 : 0) as Index,
    lang: (l === 'en' ? 'en' : 'zh') as Lang,
  }
}
function path(page: Page, study: Study, index: Index, lang: Lang) {
  return '#' + [page, study.id, index === 1 ? 'safety' : 'primary', lang].join('/')
}
export default function App() {
  const [route, setRoute] = useState(readAddress)
  const { study, index, lang, page } = route
  const [sheet, show] = useState<Sheet>(null)
  const [question, setQuestion] = useState(0)
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en)
  function routeTo(p: Page, s: Study, i: Index, l: Lang, replace = false) {
    const url = path(p, s, i, l)
    if (location.hash !== url) {
      if (replace) history.replaceState(null, '', url)
      else history.pushState(null, '', url)
    }
    if (p !== page || study !== s) window.scrollTo({ top: 0 })
    else if (page === 'read' && index !== i)
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    show(null)
    setRoute({ page: p, study: s, index: i, lang: l })
  }
  const data: Session = {
    ...route,
    t,
    show,
    go: (p, s = study, i = index) => routeTo(p, s, i, lang),
    toggleLang: () => routeTo(page, study, index, lang === 'zh' ? 'en' : 'zh', true),
  }
  useEffect(() => {
    const listener = () => {
      setRoute(readAddress())
      show(null)
    }
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  }, [])
  const nav = [
    [PanelsTopLeft, t('试验解读', 'Study view')],
    [ClipboardCheck, t('表述核查', 'Claim check')],
    [BookMarked, t('证据库', 'Library')],
    [Calculator, t('自建对照', 'Custom data')],
  ] as const
  const titles = {
    study: t('切换研究', 'Choose a study'),
    method: t('关于千人镜', 'About MilleLens'),
    evidence: t('研究证据', 'Study evidence'),
    repeat: t('复述练习', 'Teach-back'),
    definition: t('结局定义', 'Outcome definition'),
    card: t('沟通卡', 'Discussion card'),
    model: t('三维示意', '3D study'),
    atlas: t('仿真图', 'Anatomical illustration'),
    present: t('讲解模式', 'Present'),
  }
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title =
      nav[pages.indexOf(page)][1] + ' · ' + study.id + ' · ' + t('千人镜 ', '') + 'MilleLens'
  }, [lang, study, page])
  return (
    <SessionContext.Provider value={data}>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        {t('跳到内容', 'Skip to content')}
      </a>
      <header className="top">
        <div className="wrap bar">
          <button
            className="logo"
            onClick={() => data.go('read')}
            title={t('千人镜首页', 'MilleLens home')}
          >
            <Brand />
          </button>
          <nav aria-label={t('主导航', 'Navigation')}>
            {nav.map(([Icon, name], n) => (
              <button
                key={n}
                aria-current={page === pages[n] ? 'page' : undefined}
                onClick={() => data.go(pages[n])}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <button
              className="icon globe"
              onClick={data.toggleLang}
              aria-label={t('EN · Switch to English', '中 · 切换中文')}
              title={t('Switch to English', '切换中文')}
            >
              <Languages />
              {t('EN', '中')}
            </button>
            {page === 'read' && (
              <button
                type="button"
                className="icon present-btn"
                aria-label={titles.present}
                title={titles.present}
                aria-haspopup="dialog"
                onClick={() => show('present')}
              >
                <Presentation />
                <span>{titles.present}</span>
              </button>
            )}
            {page === 'compose' || page === 'library' ? (
              <button className="btn ink" onClick={() => show('method')}>
                <CircleHelp />
                {t('方法说明', 'Methods')}
              </button>
            ) : (
              <button
                className="btn ink"
                onClick={() => {
                  setQuestion(0)
                  show('card')
                }}
              >
                <Share2 size={17} />
                {t('沟通卡', 'Study card')}
              </button>
            )}
          </div>
        </div>
      </header>
      <main tabIndex={-1} id="content" className="wrap" data-page={page}>
        {page === 'read' && <Read />}
        {page === 'library' && <Library />}
        {page === 'compose' && <Compose />}
        {page === 'check' && <Check />}
      </main>
      <footer className="wrap main-foot">
        <small>
          {t(
            '临床试验沟通工具 · 群体观察数据，不能预测个人获益或替代诊疗。',
            'Study communication tool · Group observations cannot predict your own benefit or replace care.',
          )}
        </small>
        <button className="text-btn" onClick={() => show('method')}>
          <CircleHelp size={15} />
          {t('方法与边界', 'Methods & limits')}
        </button>
      </footer>
      {sheet && (
        <SheetFrame
          key={sheet}
          title={titles[sheet]}
          styleName={sheet === 'model' ? 'expanded' : sheet}
        >
          {sheet === 'atlas' && <AtlasViewer />}
          {sheet === 'study' && <StudyMenu />}
          {sheet === 'present' && <Present />}
          {sheet === 'definition' && <Definition />}
          {sheet === 'evidence' && <Evidence />}
          {sheet === 'method' && <Methods />}
          {sheet === 'card' && <Card initial={question} />}
          {sheet === 'repeat' && (
            <Teach
              openCard={(i) => {
                setQuestion(i)
                show('card')
              }}
            />
          )}
          {sheet === 'model' && <OrganView large organ={study.organ} />}
        </SheetFrame>
      )}
    </SessionContext.Provider>
  )
}
