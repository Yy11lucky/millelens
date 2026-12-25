import { useRef, useEffect, useState, type ReactNode } from 'react'
import { RotateCcw, Maximize2, Orbit, X, Layers2, ZoomIn, ZoomOut } from 'lucide-react'
import { poses, type Organ } from './poses.ts'
import { useSession } from '../ui/context.tsx'
import heart from '../models/heart.glb?url'
import kidney from '../models/kidney.glb?url'
import brain from '../models/brain.glb?url'
import stillHeart from '../models/heart.webp'
import stillKidney from '../models/kidney.webp'
import stillBrain from '../models/brain.webp'
const posters = { heart: stillHeart, kidney: stillKidney, brain: stillBrain }
const files = { heart, kidney, brain }
type Props = { organ: Organ; large?: boolean; children?: ReactNode }
export function Dial() {
  return (
    <svg className="dial" viewBox="0 0 500 500" aria-hidden="true">
      <circle cx="250" cy="250" r="217" strokeDasharray="2 6" opacity=".72" />
      <circle cx="250" cy="250" r="205" opacity=".66" />
      <circle cx="250" cy="250" r="188" strokeDasharray="60 5 2 5 119 7" opacity=".32" />
      <circle cx="250" cy="250" r="244" opacity=".28" />
      {Array.from({ length: 120 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 3 + ' 250 250)'}
          d={i % 10 === 0 ? 'M250 13v11' : 'M250 19v5'}
          opacity={i % 10 === 0 ? '.95' : '.44'}
        />
      ))}
      {[49, 144, 228, 291].map((deg, i) => (
        <g key={i} transform={'rotate(' + deg + ' 250 250)'}>
          <circle cx="250" cy="45" r="3.4" fill="currentColor" stroke="none" />
          <circle cx="250" cy="45" r="8.8" stroke="currentColor" opacity=".47" />
        </g>
      ))}
    </svg>
  )
}
export function OrganView({ organ, large = false, children }: Props) {
  const { t, show } = useSession()
  const canvas = useRef<HTMLCanvasElement>(null)
  const [online, setOnline] = useState<'loading' | 'ready' | 'still'>('loading')
  const [pose, change] = useState(poses[organ])
  const active = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const redraw = useRef<((pose: typeof poses.heart) => void) | null>(null)
  const last = useRef(pose)
  const name = { heart: t('心脏', 'Heart'), brain: t('脑', 'Brain'), kidney: t('肾脏', 'Kidney') }[
    organ
  ]
  useEffect(() => {
    const el = canvas.current!
    const controller = new AbortController()
    let observer: ResizeObserver | undefined
    const fallback = () => {
      if (!controller.signal.aborted) setOnline('still')
    }
    el.addEventListener('webglcontextlost', fallback)
    const mount = async () => {
      if (
        !window.WebGL2RenderingContext ||
        !el.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
      )
        return fallback()
      const { buildStudio } = await import('./studio.ts')
      if (controller.signal.aborted) return
      const paint = await buildStudio(el, files[organ], controller.signal)
      if (!paint || controller.signal.aborted) return
      redraw.current = paint
      observer = new ResizeObserver(() => paint(last.current))
      observer.observe(el)
      paint(last.current)
      setOnline('ready')
    }
    mount().catch(fallback)
    return () => {
      el.removeEventListener('webglcontextlost', fallback)
      observer?.disconnect()
      redraw.current = null
      controller.abort()
    }
  }, [organ])
  useEffect(() => {
    last.current = pose
    const frame = requestAnimationFrame(() => redraw.current?.(pose))
    return () => cancelAnimationFrame(frame)
  }, [pose])
  function orbit(yaw: number, pitch: number) {
    change((old) => ({ ...old, yaw, pitch: Math.min(1.51, Math.max(-1.51, pitch)) }))
  }
  const available = online === 'ready'
  const label = t('拖动或用方向键旋转', 'Drag or use arrows to rotate')
  return (
    <div className={'specimen' + (large ? ' big-model' : '')} data-organ={organ}>
      <Dial />
      <div className="under-glow" />
      <div className="model-plane">
        <img
          alt={available ? '' : name + t('示意模型', ' illustration')}
          src={posters[organ]}
          className={'poster ' + (available ? 'off' : '')}
          draggable={false}
        />
        <canvas
          ref={canvas}
          className={available ? 'ready' : ''}
          aria-label={name + ' · ' + label}
          role="img"
          tabIndex={available ? 0 : -1}
          aria-hidden={!available}
          data-state={online}
          onKeyDown={(e) => {
            if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
            e.preventDefault()
            if (e.key === 'Home') change(poses[organ])
            else
              orbit(
                pose.yaw + (e.key === 'ArrowRight' ? 0.2 : e.key === 'ArrowLeft' ? -0.2 : 0),
                pose.pitch + (e.key === 'ArrowDown' ? 0.15 : e.key === 'ArrowUp' ? -0.15 : 0),
              )
          }}
          onPointerDown={(e) => {
            if (!available || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            active.current = { x: e.clientX, y: e.clientY, ...pose }
          }}
          onPointerMove={(e) => {
            const from = active.current
            if (from && e.currentTarget.hasPointerCapture(e.pointerId)) {
              const k = 4.8 / e.currentTarget.clientWidth
              orbit(from.yaw + (e.clientX - from.x) * k, from.pitch + (e.clientY - from.y) * k)
            }
          }}
          onLostPointerCapture={() => {
            active.current = null
          }}
        />
      </div>
      <div className="model-tools">
        {!large ? (
          <button
            className="icon"
            onClick={() => show('model')}
            aria-label={t('放大模型', 'Expand model')}
            title={t('放大模型', 'Expand model')}
          >
            <Maximize2 />
          </button>
        ) : (
          <button className="icon" onClick={() => show(null)} aria-label={t('关闭', 'Close')}>
            <X />
          </button>
        )}
        {available && (
          <>
            <button
              className="icon"
              onClick={() => change({ ...pose, etched: !pose.etched })}
              aria-label={t('等高线', 'Contour lines')}
              aria-pressed={pose.etched}
              title={t('等高线', 'Contour lines')}
            >
              <Layers2 />
            </button>
            <button
              className="icon"
              onClick={() => change(poses[organ])}
              aria-label={t('重置模型', 'Reset model')}
              title={t('重置模型', 'Reset model')}
            >
              <RotateCcw />
            </button>
            {large && (
              <>
                <button
                  className="icon"
                  aria-label={t('放大', 'Zoom in')}
                  disabled={pose.scale >= 1.75}
                  onClick={() => change({ ...pose, scale: pose.scale + 0.25 })}
                >
                  <ZoomIn />
                </button>
                <button
                  className="icon"
                  aria-label={t('缩小', 'Zoom out')}
                  disabled={pose.scale <= 0.75}
                  onClick={() => change({ ...pose, scale: pose.scale - 0.25 })}
                >
                  <ZoomOut />
                </button>
              </>
            )}
          </>
        )}
      </div>
      {children}
      <div className="model-tip">
        {available ? (
          <>
            <Orbit size={15} /> {t('拖动旋转', 'Drag to rotate')}
          </>
        ) : (
          name + t('示意', ' illustration')
        )}
      </div>
      {large && (
        <div className="model-caption">
          {name} ·{' '}
          {t(
            '艺术化三维示意，不用于解剖定位或诊断',
            'Illustrative 3D model, not for anatomical localization or diagnosis',
          )}
        </div>
      )}
    </div>
  )
}
