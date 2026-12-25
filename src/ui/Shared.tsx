import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, ChevronDown, Check, BookOpen, Copy, X, ExternalLink } from 'lucide-react'
import { useSession } from './context.tsx'
import { sources, studies, type Study } from '../core/evidence.ts'
import { posters } from '../scene/plates.ts'
import logo from '../mark.svg'

export function Brand() {
  return (
    <span className="brand">
      <img width="41" height="41" alt="" src={logo} />
      <span>MilleLens</span>
      <b>千人镜</b>
    </span>
  )
}
export function FieldSelect() {
  const { study, t, show } = useSession()
  return (
    <button
      className="study-select"
      aria-haspopup="dialog"
      onClick={() => show('study')}
      aria-label={t('切换研究', 'Switch study') + ' · ' + study.id}
    >
      <span className="signal"></span>
      {study.id} <ChevronDown size={16} />
    </button>
  )
}
export function StudyMenu() {
  const { page, lang, study, t, go, show } = useSession()
  return (
    <div className="select-list">
      {studies.map((s) => (
        <button
          key={s.id}
          aria-pressed={s === study}
          onClick={() => {
            if (s !== study) go(page, s, 0)
            show(null)
          }}
        >
          <img src={posters[s.organ]} alt="" width="54" height="54" />
          <span>
            <b>{s.id}</b> · {s.topic[lang]}
            <small>
              {s.intervention[lang]} vs {s.control[lang]}
            </small>
          </span>
          {study === s && <Check size={20} />}
        </button>
      ))}
      <button className="plain" onClick={() => go('library')}>
        <BookOpen size={17} />
        {t('浏览证据库', 'Open library')}
        <ArrowUpRight size={16} />
      </button>
    </div>
  )
}
export function StudyLinks({ s }: { s: Study }) {
  const { t } = useSession()
  const urls = sources(s)
  return (
    <div className="sources">
      <a href={urls.doi} target="_blank" rel="noopener noreferrer">
        {t('期刊原文', 'Journal')}
        <ExternalLink size={14} />
      </a>
      <a href={urls.pubmed} target="_blank" rel="noopener noreferrer">
        PubMed <ExternalLink size={14} />
      </a>
      <a href={urls.registry} target="_blank" rel="noopener noreferrer">
        {s.nct} <ExternalLink size={14} />
      </a>
    </div>
  )
}
export function SheetFrame({
  title,
  children,
  styleName = '',
  onClose,
}: {
  title: string
  children: ReactNode
  styleName?: string
  onClose?: () => void
}) {
  const { show, t } = useSession()
  const dismiss = onClose ?? (() => show(null))
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    const focused = document.activeElement
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    return () => {
      node.close()
      document.body.style.overflow = before
      if (focused instanceof HTMLElement) focused.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'sheet ' + styleName}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div className="dialog-box">
        {!['expanded', 'present', 'atlas'].includes(styleName) && (
          <header>
            <h2>{title}</h2>
            <button className="icon" aria-label={t('关闭', 'Close')} onClick={dismiss}>
              <X />
            </button>
          </header>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  )
}
export function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useSession()
  const [state, status] = useState<'ready' | 'copied' | 'manual'>('ready')
  useEffect(() => {
    if (state === 'copied') {
      const h = setTimeout(() => status('ready'), 2200)
      return () => clearTimeout(h)
    }
  }, [state])
  return (
    <>
      <button
        className="btn muted"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            status('copied')
          } catch {
            status('manual')
          }
        }}
      >
        <span aria-live="polite">{state === 'copied' ? t('已复制', 'Copied') : label}</span>
        {state === 'copied' ? <Check size={16} /> : <Copy size={16} />}
      </button>
      {state === 'manual' && (
        <label className="manual-copy">
          {t('请选中文字复制', 'Select the text to copy')}
          <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  )
}
