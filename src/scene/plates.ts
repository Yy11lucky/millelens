import heart from '../atlas/heart.png'
import kidney from '../atlas/kidney.png'
import brain from '../atlas/brain.png'
import { both, type Local } from '../core/evidence.ts'
import type { Organ } from './poses.ts'

export const posters = { heart, kidney, brain }

// The coordinates frame regions in a particular illustration. They are
// not landmarks on a subject and have no physical scale.
type Region = { label: Local; x: number; y: number; zoom: number }
interface Plate {
  title: Local
  reference: string
  areas: readonly Region[]
}
export const plates: Record<Organ, Plate> = {
  heart: {
    title: both('心脏 · 前面', 'Heart · Anterior view'),
    reference: 'https://www.nhlbi.nih.gov/health/heart/anatomy',
    areas: [
      { label: both('大血管', 'Great vessels'), x: 0.49, y: 0.22, zoom: 2.1 },
      { label: both('心表血管', 'Surface vessels'), x: 0.63, y: 0.55, zoom: 2.45 },
      { label: both('心尖', 'Apex'), x: 0.68, y: 0.82, zoom: 2.15 },
    ],
  },
  kidney: {
    title: both('肾脏 · 冠状切面', 'Kidney · Coronal section'),
    reference: 'https://www.ncbi.nlm.nih.gov/books/NBK482385/',
    areas: [
      { label: both('皮质与髓质', 'Cortex & medulla'), x: 0.32, y: 0.43, zoom: 2.2 },
      { label: both('肾盏与肾盂', 'Calyces & pelvis'), x: 0.54, y: 0.5, zoom: 2.3 },
      { label: both('肾门', 'Hilum'), x: 0.725, y: 0.5, zoom: 2.45 },
    ],
  },
  brain: {
    title: both('脑 · 外侧面', 'Brain · Lateral view'),
    reference:
      'https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain',
    areas: [
      { label: both('脑沟与脑回', 'Sulci & gyri'), x: 0.47, y: 0.26, zoom: 2 },
      { label: both('脑表血管', 'Surface vessels'), x: 0.28, y: 0.47, zoom: 2.5 },
      { label: both('小脑与脑干', 'Cerebellum & brainstem'), x: 0.69, y: 0.775, zoom: 2.2 },
    ],
  },
}
