import { useEffect, useRef, useState } from 'react'
import { Box, Image, Maximize2, ZoomIn, ZoomOut, X, Scan, ExternalLink } from 'lucide-react'
import { useSession } from '../ui/context.tsx'
import { Dial, OrganView } from './OrganView.tsx'
import { posters, plates } from './plates.ts'
import type { Organ } from './poses.ts'

export function Anatomy({ organ }: { organ: Organ }) {
  const [model, setModel] = useState(false)
  const { lang, t, show } = useSession()
  const title = plates[organ].title[lang]
  const toggle = (
    <button
      className={'switch-medium ' + (model ? 'to-plate' : 'to-model')}
      onClick={() => setModel(!model)}
    >
      {model ? (
        <>
          <Image />
          {t('仿真图', 'Illustration')}
        </>
      ) : (
        <>
          <Box />
          {t('旋转 3D', 'View 3D')}
        </>
      )}
    </button>
  )
  if (model) return <OrganView organ={organ}>{toggle}</OrganView>
  return (
    <div className="specimen is-plate" data-organ={organ}>
      <Dial />
      <div className="under-glow" />
      <button
        className="atlas-expand"
        aria-label={t('放大仿真图', 'Enlarge illustration') + ' · ' + title}
        title={t('点击放大', 'Click to enlarge')}
        onClick={() => show('atlas')}
      >
        <img src={posters[organ]} draggable={false} className="atlas-image" alt={title} />
        <span className="plate-fullscreen">
          <Maximize2 />
        </span>
      </button>
      <span className="plate-origin">
        <span>{title} · </span>
        {t('AI 仿真图', 'AI illustration')}
      </span>
      {toggle}
    </div>
  )
}

type Point = { x: number; y: number }
type Pose = Point & { zoom: number }
const home: Pose = { x: 0.5, y: 0.5, zoom: 1 }
const bound = (a: number, min: number, max: number) => Math.min(max, Math.max(min, a))
function limits(n: number, axis: number, side: number, zoom: number) {
  const edge = Math.min(0.5, axis / (side * zoom * 2))
  return bound(n, edge, 1 - edge)
}

export function AtlasViewer() {
  const {
    study: { organ },
    lang,
    t,
    show,
  } = useSession()
  const plate = plates[organ]
  const screen = useRef<HTMLDivElement>(null)
  const [area, choose] = useState(-1)
  const [pose, setPose] = useState(home)
  const [drag, dragging] = useState(false)
  const contacts = useRef(new Map<number, Point>())
  const view = useRef(home)
  const [size, resize] = useState({ width: 1, height: 1 })
  const side = Math.min(size.width, size.height) * 0.94
  const locate = (p: Pose) => {
    view.current = p
    setPose(p)
  }
  function focus(i: number) {
    choose(i)
    locate(plate.areas[i] ?? home)
  }
  function frame(width: number, height: number, p: Pose) {
    const edge = 0.94 * Math.min(width, height)
    return {
      x: limits(p.x, width, edge, p.zoom),
      y: limits(p.y, height, edge, p.zoom),
      zoom: p.zoom,
    }
  }
  function pan(dx: number, dy: number) {
    const { zoom, x, y } = frame(size.width, size.height, view.current)
    if (zoom === 1) return
    choose(-1)
    locate(
      frame(size.width, size.height, {
        zoom,
        x: x - dx / (side * zoom),
        y: y - dy / (side * zoom),
      }),
    )
  }
  // Keep the same point under the cursor when zooming off center.
  function scale(factor: number, at?: Point) {
    const { width, height, left, top } = screen.current!.getBoundingClientRect()
    const a = frame(width, height, view.current)
    const zoom = bound(a.zoom * factor, 1, 3.5)
    const k = (1 / a.zoom - 1 / zoom) / (0.94 * Math.min(width, height))
    const x = a.x + (at ? (at.x - left - width / 2) * k : 0)
    const y = a.y + (at ? (at.y - top - height / 2) * k : 0)
    choose(-1)
    locate(frame(width, height, { x, y, zoom }))
  }
  useEffect(() => {
    const el = screen.current!
    const observer = new ResizeObserver(([e]) =>
      resize({ width: e.contentRect.width, height: e.contentRect.height }),
    )
    observer.observe(el)
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      scale(Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.0016 : 0.05)), {
        x: e.clientX,
        y: e.clientY,
      })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  const v = frame(size.width, size.height, pose)
  const title = plate.title[lang]
  return (
    <section className={'sheet-plate organ-' + organ}>
      <div className="plate-title">
        <div>
          <h2>{title}</h2>
          <small>
            {t(
              'AI 生成解剖示意 · 仅供教学，细节可能有偏差',
              'AI-generated illustration · For education only. Details may vary.',
            )}
          </small>
        </div>
        <button className="icon" onClick={() => show(null)} aria-label={t('关闭', 'Close')}>
          <X />
        </button>
      </div>
      <div
        ref={screen}
        className="plate-viewport"
        data-scaled={v.zoom > 1}
        data-dragging={drag}
        role="group"
        aria-label={t(
          '可缩放图像，用加减键缩放，方向键平移，Home 复位',
          'Zoom with plus and minus, pan with arrows, Home to reset',
        )}
        tabIndex={0}
        onKeyDown={(e) => {
          const keys: Record<string, () => void> = {
            '+': () => scale(1.4),
            '=': () => scale(1.4),
            '-': () => scale(1 / 1.4),
            Home: () => focus(-1),
            ArrowLeft: () => pan(55, 0),
            ArrowRight: () => pan(-55, 0),
            ArrowUp: () => pan(0, 55),
            ArrowDown: () => pan(0, -55),
          }
          if (e.ctrlKey || e.metaKey || e.altKey || !Object.hasOwn(keys, e.key)) return
          e.preventDefault()
          keys[e.key]()
        }}
        onDoubleClick={(e) => (v.zoom > 1 ? focus(-1) : scale(2, { x: e.clientX, y: e.clientY }))}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          contacts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          dragging(true)
        }}
        onPointerMove={(e) => {
          const active = contacts.current
          const last = active.get(e.pointerId)
          if (!last) return
          const next = { x: e.clientX, y: e.clientY }
          active.set(e.pointerId, next)
          if (active.size === 1) pan(next.x - last.x, next.y - last.y)
          else if (active.size === 2) {
            const other = [...active.values()].find((p) => p !== next)!
            const before = Math.hypot(last.x - other.x, last.y - other.y)
            const after = Math.hypot(next.x - other.x, next.y - other.y)
            if (before > 2 && after > 2) scale(after / before, other)
          }
        }}
        onLostPointerCapture={(e) => {
          contacts.current.delete(e.pointerId)
          if (!contacts.current.size) dragging(false)
        }}
      >
        <img
          className="atlas-image"
          alt={title}
          draggable={false}
          src={posters[organ]}
          style={{
            width: side,
            height: side,
            transform: 'translate(-' + v.x * 100 + '%,-' + v.y * 100 + '%) scale(' + v.zoom + ')',
            transformOrigin: v.x * 100 + '% ' + v.y * 100 + '%',
          }}
        />
      </div>
      <div className="plate-footer">
        <div className="view-zones" role="group" aria-label={t('局部放大', 'Detail views')}>
          <button aria-pressed={v.zoom === 1} onClick={() => focus(-1)}>
            {t('全图', 'Overview')}
          </button>
          {plate.areas.map((a, i) => (
            <button key={i} aria-pressed={area === i} onClick={() => focus(i)}>
              {a.label[lang]}
            </button>
          ))}
        </div>
        <div className="plate-zoom">
          <button
            className="icon"
            disabled={v.zoom <= 1}
            onClick={() => scale(1 / 1.45)}
            aria-label={t('缩小', 'Zoom out')}
          >
            <ZoomOut />
          </button>
          <output>{Math.round(v.zoom * 100)}%</output>
          <button
            className="icon zoom-atlas-in"
            disabled={v.zoom >= 3.5}
            onClick={() => scale(1.45)}
            aria-label={t('放大', 'Zoom in')}
          >
            <ZoomIn />
          </button>
          <button className="icon" aria-label={t('复位', 'Reset view')} onClick={() => focus(-1)}>
            <Scan />
          </button>
        </div>
        <div className="plate-instructions">
          <span>{t('双击缩放，放大后拖动查看', 'Double-click to zoom. Drag to pan.')}</span>
          <a href={plate.reference} target="_blank" rel="noopener noreferrer">
            {t('解剖参考', 'Anatomy reference')}
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </section>
  )
}
