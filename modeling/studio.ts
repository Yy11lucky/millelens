import heart from '../src/models/heart.glb?url'
import kidney from '../src/models/kidney.glb?url'
import brain from '../src/models/brain.glb?url'
import { buildStudio } from '../src/scene/studio'
import { poses } from '../src/scene/poses'
const p = new URLSearchParams(location.search)
const src = { heart, kidney, brain }
const codes = Object.keys(src) as (keyof typeof src)[]
const active = codes.filter((k) => !p.has('id') || p.get('id') === k)
if (!p.has('transparent')) document.body.style.background = '#e8f2ff'
await Promise.all(
  active.map(async (id) => {
    const canvas = document.createElement('canvas')
    document.querySelector('main')!.append(canvas)
    const draw = await buildStudio(canvas, src[id], new AbortController().signal)
    draw?.({
      ...poses[id],
      yaw: poses[id].yaw + Number(p.get('yaw')),
      pitch: poses[id].pitch + Number(p.get('pitch')),
      etched: p.has('lines'),
    })
    canvas.dataset.ready = 'yes'
  }),
)
document.body.dataset.ready = String(active.length)
