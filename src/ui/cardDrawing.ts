import { encode } from 'uqr'
import { sources, type Lang, type Study } from '../core/evidence.ts'
import { delta, dots, fraction, fmt, rate } from '../core/stats.ts'
import { questions } from '../core/questions.ts'
import logo from '../mark.svg'

const family = 'Manrope, "MilleLens Han", "PingFang SC", "Microsoft YaHei", sans-serif'
const ink = '#102441',
  blue = '#225ad8',
  gray = '#425775',
  teal = '#00746e',
  amber = '#aa4318'
const paper = '#ffffff',
  rule = '#d7e1ef',
  mutedDot = '#ced9e9'
const studio = {
  heart: ['#0b1e40', '#1c487b', '#4072ab'],
  kidney: ['#06263e', '#0b555e', '#23848b'],
  brain: ['#181f44', '#393f80', '#665fb3'],
}
type Drawing = CanvasRenderingContext2D
async function loadImage(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// Keep decimals, hyphenated words and Chinese closing punctuation together.
function wrap(c: Drawing, text: string, width: number) {
  const tokens = text.match(/(?:[a-zA-Z0-9,.%/+–≥²-]+|.)[，。、：；）！？]*/gu) ?? []
  const out: string[] = []
  let line = ''
  for (const token of tokens) {
    if (line && c.measureText(line + token).width > width) {
      out.push(line.trimEnd())
      line = ''
    }
    line += line ? token : token.trimStart()
  }
  if (line) out.push(line.trimEnd())
  return out
}

// Match the ten blocks, reading order and group colors of the interactive chart.
function grid(c: Drawing, x: number, y: number, count: number, tone: string) {
  for (let k = 0; k < 1000; k++) {
    const px = x + 2.5 + (Math.floor(k / 100) % 5) * 63 + (k % 10) * 5.7
    const py = y + 2.5 + Math.floor(k / 500) * 54 + Math.floor((k % 100) / 10) * 4.86
    c.beginPath()
    c.arc(px, py, k < count ? 2.28 : 1.72, 0, Math.PI * 2)
    c.fillStyle = k < count ? tone : mutedDot
    c.fill()
  }
}

function plate(c: Drawing, organ: Study['organ'], image: HTMLImageElement) {
  const [dark, medium, light] = studio[organ]
  const gradient = c.createRadialGradient(590, 78, 8, 590, 78, 358)
  gradient.addColorStop(0, light)
  gradient.addColorStop(0.45, medium)
  gradient.addColorStop(1, dark)
  c.save()
  c.beginPath()
  c.rect(0, 0, 720, 164)
  c.clip()
  c.fillStyle = gradient
  c.fillRect(0, 0, 720, 164)
  c.lineWidth = 0.7
  c.strokeStyle = '#ebf6ff46'
  for (const radius of [76, 86, 101]) {
    c.beginPath()
    c.arc(590, 82, radius, 0, Math.PI * 2)
    c.stroke()
  }
  for (let k = 0; k < 120; k++) {
    const r = k % 5 === 0 ? 99 : 95
    const theta = (Math.PI * 2 * k) / 120
    c.beginPath()
    c.moveTo(590 + 92 * Math.cos(theta), 82 + 92 * Math.sin(theta))
    c.lineTo(590 + r * Math.cos(theta), 82 + r * Math.sin(theta))
    c.stroke()
  }
  c.drawImage(image, 513, 5, 154, 154)
  c.restore()
}

// This is generated locally. The only payload is the paper's public DOI link.
// Four clear modules on every side, integral pixel boundaries at 2× resolution.
function qr(c: Drawing, url: string) {
  const { data, size } = encode(url, { ecc: 'M', border: 4 })
  const pitch = Math.floor(190 / size) / 2
  const x = 649 - Math.round(size * pitch) / 2
  const y = 956 - Math.round(size * pitch) / 2
  c.fillStyle = ink
  data.forEach((row, i) =>
    row.forEach((on, j) => {
      if (on) c.fillRect(x + j * pitch, y + i * pitch, pitch, pitch)
    }),
  )
}

/** A 720 × 1,030 layout rendered directly at twice the paper resolution. */
export async function drawCard(s: Study, l: Lang, question: number, poster: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1440
  canvas.height = 2060
  const c = canvas.getContext('2d')
  if (!c) throw Error('Canvas unavailable')
  const [image, mark] = await Promise.all([
    loadImage(poster),
    loadImage(logo),
    document.fonts.load('700 16px Manrope', 'MilleLens'),
    document.fonts.load('600 16px "MilleLens Han"', '千人镜'),
  ])
  const t = (zh: string, en: string) => (l === 'zh' ? zh : en)
  c.scale(2, 2)
  const font = (weight: number, size: number) => weight + ' ' + size + 'px ' + family
  const text = (
    msg: string,
    x: number,
    y: number,
    size = 16,
    color = ink,
    weight = 500,
    limit = 648,
    align: CanvasTextAlign = 'left',
  ) => {
    c.font = font(weight, size)
    c.fillStyle = color
    c.textAlign = align
    c.fillText(msg, x, y, limit)
  }
  const para = (msg: string, y: number, size: number, width = 648, lh = 18) => {
    c.font = font(500, size)
    const rows = wrap(c, msg, width)
    rows.forEach((row, i) => text(row, 36, y + lh * i, size, gray, 500, width))
  }
  const rect = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  rect(0, 0, 720, 1030, 0, paper)
  plate(c, s.organ, image)
  c.drawImage(mark, 35, 17, 26, 26)
  text('MilleLens', 68, 36, 17, paper, 800)
  rect(154, 23, 1, 15, 0, '#8baad2')
  text(t('千人镜   ·   研究沟通卡', 'Study discussion card'), 166, 35, 14, '#deedff', 600)
  text(s.id, 35, 87, 39, paper, 800)
  text(
    s.intervention[l] + t('组与', '   vs   ') + s.control[l] + t('组相比', ''),
    36,
    117,
    18,
    paper,
    640,
    454,
  )
  text(
    s.period[l] + '   ·   ' + fmt(s.n) + ' ' + t('人入组', 'enrolled'),
    36,
    143,
    15,
    '#d5e6fc',
    580,
  )
  para(s.population[l], 190, 14, 648, 19)
  s.endpoints.forEach((e, i) => {
    const y = 224 + 270 * i
    rect(36, y, 648, 1, 0, rule)
    const tone = i === 0 ? blue : amber
    const tint = i === 0 ? '#eaf2ff' : '#fff1e7'
    const type = i === 0 ? t('主要结局', 'Primary') : t('安全性结局', 'Safety')
    const labelWidth = l === 'zh' ? 94 : 81
    rect(36, y + 15, labelWidth, 28, 7, tint)
    text(type, 36 + labelWidth / 2, y + 34, 13, tone, 690, labelWidth - 12, 'center')
    const deltaWidth = l === 'zh' ? 162 : 198
    const titleX = 48 + labelWidth
    text(e.name[l], titleX, y + 36, l === 'zh' ? 20 : 18, ink, 720, 684 - titleX - deltaWidth - 10)
    text(delta(e, l), 684, y + 36, l === 'zh' ? 19 : 16, tone, 780, deltaWidth, 'right')
    para(e.definition[l], y + 65, 14)
    const arms = [
      [s.control[l], e.control],
      [s.intervention[l], e.intervention],
    ] as const
    rect(359.5, y + 98, 1, 155, 0, rule)
    arms.forEach(([name, arm], j) => {
      const x = 36 + 342 * j
      const dark = j === 0 ? blue : teal
      const bright = j === 0 ? '#3e6fee' : '#009e96'
      const n = dots(arm)
      rect(x, y + 105, 9, 9, 4.5, bright)
      text(name, x + 16, y + 115, 15, ink, 700, 170)
      text(String(n), x + 240, y + 116, 25, dark, 800, 53, 'right')
      text('/ 1,000', x + 248, y + 115, 15, gray, 560, 58)
      grid(c, x, y + 127, n, bright)
      text(t('实际发生   ', 'Observed   ') + fraction(arm), x, y + 249, 14, gray, 550, 222)
      text(rate(arm), x + 306, y + 249, 15, dark, 740, 70, 'right')
    })
  })
  rect(36, 764, 648, 1, 0, rule)
  para(
    t(
      '每个点代表 1 人，彩色表示发生该事件。各组人数与差值分别取整。两种结局不能相减。',
      'One dot per person. Color marks events. Groups and differences are rounded separately. Do not subtract these outcomes.',
    ),
    787,
    13,
    648,
    17,
  )
  rect(36, 820, 648, 72, 13, '#eef4ff')
  rect(36, 831, 4, 50, 2, blue)
  text(t('带回诊室的问题', 'Ask at the next visit'), 55, 846, 14, blue, 670)
  text(questions[question][l], 55, 875, 18, ink, 720, 608)
  text(s.title, 36, 922, 13, ink, 680, 553)
  text(
    s.journal + ' ' + s.year + '    ·    DOI ' + s.doi + '    ·    ' + s.nct,
    36,
    944,
    13,
    gray,
    550,
    553,
  )
  text(t('扫码查看期刊原文，需联网', 'Scan to open the paper online'), 36, 966, 13, blue, 650)
  text(
    t('器官图为 AI 生成示意', 'AI-generated organ illustration'),
    589,
    966,
    12,
    gray,
    550,
    315,
    'right',
  )
  qr(c, sources(s).doi)
  rect(36, 987, 556, 1, 0, rule)
  text(
    t(
      '仅展示部分群体观察结果，不能预测个人获益或指导用药。',
      'Selected observations only. No individual predictions or treatment advice.',
    ),
    36,
    1009,
    13,
    gray,
    570,
    648,
  )
  return canvas.toDataURL('image/png')
}
