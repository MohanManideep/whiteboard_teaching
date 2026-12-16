import type { Beat, MarkerColor, MarkKind, Page } from './schema'

/** Something written or drawn on a board, built from the beats of a page. */
export interface BoardElement {
  id: string
  kind: 'title' | 'write' | 'formula' | 'sketch' | 'plot'
  text: string
  color: MarkerColor
  /** The beat that puts it on the board. */
  beat: number
  /** Sketch only: the parts drawn in each beat. */
  parts: { beat: number; svg: string; color: MarkerColor }[]
  exprs: string[]
  xRange: number[]
}

export interface BoardModel {
  text: BoardElement[]
  figures: BoardElement[]
}

export const cleanId = (s: string | undefined) => (s ?? '').trim().replace(/^#/, '').replace(/[^\w-]/g, '_')

/** Lays the beats of a page out as board elements: notes in the text column, drawings in the figure column. */
export function buildBoard(page: Page): BoardModel {
  const text: BoardElement[] = []
  const figures: BoardElement[] = []
  const byId = new Map<string, BoardElement>()
  page.beats.forEach((beat, i) => {
    const a = beat.action
    if (!a || a.type === 'point' || a.type === 'talk') return
    const given = cleanId(a.id)
    if (a.type === 'sketch') {
      const sketches = figures.filter((f) => f.kind === 'sketch')
      // Same id, or no id at all: add to the diagram already on the board.
      const existing = given ? byId.get(given) : sketches[sketches.length - 1]
      if (existing?.kind === 'sketch') {
        existing.parts.push({ beat: i, svg: a.svg ?? '', color: a.color ?? 'black' })
        return
      }
    }
    if (a.type === 'title' || a.type === 'write' || a.type === 'formula') {
      if (!(a.text ?? '').trim()) return
    }
    let id = given || `b${i}`
    if (byId.has(id)) id = `${id}_${i}`
    const el: BoardElement = {
      id,
      kind: a.type,
      text: a.text ?? '',
      color: a.color ?? 'black',
      beat: i,
      parts: a.type === 'sketch' ? [{ beat: i, svg: a.svg ?? '', color: a.color ?? 'black' }] : [],
      exprs: a.exprs ?? [],
      xRange: a.x_range ?? [],
    }
    byId.set(id, el)
    ;(a.type === 'sketch' || a.type === 'plot' ? figures : text).push(el)
  })
  return { text, figures }
}

/** Length of text as it is written, with inline math counting about half its source length. */
export function writtenLength(text: string): number {
  return text.replace(/\$([^$]*)\$/g, (_, m: string) => 'x'.repeat(Math.ceil(m.length / 2))).length
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const shapeCount = (svg: string) =>
  (svg.match(/<(line|path|circle|ellipse|rect|polygon|polyline|text)\b/g) ?? []).length || 1

/** How long the board action of a beat takes at normal speed, in ms. */
export function actionMs(beat: Beat): number {
  const a = beat.action
  if (!a) return 0
  switch (a.type) {
    case 'title':
      return clamp(500 + writtenLength(a.text) * 55, 800, 2600) + 450
    case 'write':
      return clamp(350 + writtenLength(a.text) * 50, 700, 3200)
    case 'formula':
      return clamp(700 + a.text.length * 28, 1000, 3200)
    case 'sketch':
      return clamp(300 + shapeCount(a.svg ?? '') * 420, 900, 6000)
    case 'plot':
      return 1000 + clamp(a.exprs?.length ?? 1, 1, 3) * 1100
    case 'point':
      return 1200
    default:
      return 0
  }
}

/** Rough speaking time of a sentence at normal speed, in ms. */
export function speechMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length
  return (words / 2.6) * 1000
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * A hand-drawn mark around a rectangle on the board, as an SVG path
 * (in board units), drawn from its start so a pen can follow it.
 */
export function markPath(kind: MarkKind, r: Rect, boardW: number, boardH: number): string {
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  const f = (n: number) => n.toFixed(1)
  switch (kind) {
    case 'underline': {
      const y = Math.min(boardH - 8, r.y + r.h + 10)
      return `M${f(r.x - 6)} ${f(y + 2)} Q${f(cx)} ${f(y + 9)} ${f(r.x + r.w + 8)} ${f(y - 2)}`
    }
    case 'highlight':
      return `M${f(r.x - 6)} ${f(cy + 2)} L${f(r.x + r.w + 6)} ${f(cy - 1)}`
    case 'tick': {
      const x = Math.min(boardW - 70, r.x + r.w + 22)
      return `M${f(x)} ${f(cy - 2)} L${f(x + 16)} ${f(cy + 18)} L${f(x + 50)} ${f(cy - 30)}`
    }
    case 'arrow': {
      const fromLeft = r.x > 190
      const ex = fromLeft ? r.x - 12 : r.x + r.w + 12
      const ey = r.y + r.h * 0.6
      const sx = clamp(fromLeft ? ex - 150 : ex + 150, 20, boardW - 20)
      const sy = clamp(ey + 90, 20, boardH - 20)
      const qx = (sx + ex) / 2 + (fromLeft ? -10 : 10)
      const qy = sy - 10
      // Arrow head: two short strokes back from the tip.
      const ang = Math.atan2(ey - qy, ex - qx)
      const h1 = [ex - 22 * Math.cos(ang - 0.5), ey - 22 * Math.sin(ang - 0.5)]
      const h2 = [ex - 22 * Math.cos(ang + 0.5), ey - 22 * Math.sin(ang + 0.5)]
      return `M${f(sx)} ${f(sy)} Q${f(qx)} ${f(qy)} ${f(ex)} ${f(ey)} L${f(h1[0])} ${f(h1[1])} M${f(ex)} ${f(ey)} L${f(h2[0])} ${f(h2[1])}`
    }
    default: {
      if (r.w > 380 || r.h > 260) {
        // A loose rounded box around something big, overshooting its start a little.
        const x0 = clamp(r.x - 16, 4, boardW - 4)
        const y0 = clamp(r.y - 14, 4, boardH - 4)
        const x1 = clamp(r.x + r.w + 16, 4, boardW - 4)
        const y1 = clamp(r.y + r.h + 14, 4, boardH - 4)
        const k = Math.min(36, (x1 - x0) / 4, (y1 - y0) / 4)
        return (
          `M${f(x0 + k)} ${f(y0 + 2)} L${f(x1 - k)} ${f(y0 - 1)} Q${f(x1)} ${f(y0)} ${f(x1 + 1)} ${f(y0 + k)} ` +
          `L${f(x1 - 1)} ${f(y1 - k)} Q${f(x1)} ${f(y1)} ${f(x1 - k)} ${f(y1 + 1)} L${f(x0 + k)} ${f(y1 - 1)} ` +
          `Q${f(x0)} ${f(y1)} ${f(x0 - 1)} ${f(y1 - k)} L${f(x0 + 1)} ${f(y0 + k)} Q${f(x0)} ${f(y0)} ${f(x0 + k + 34)} ${f(y0 - 3)}`
        )
      }
      // A loose ellipse that overshoots its start a little, like a quick circle with a marker.
      const rx = Math.min(r.w / 2 + 22, boardW / 2)
      const ry = Math.min(r.h / 2 + 16, boardH / 2)
      const start = -2.3
      const sweep = Math.PI * 2 * 1.08
      const pts: string[] = []
      const n = 44
      for (let i = 0; i <= n; i++) {
        const t = start + (sweep * i) / n
        const wobble = 1 + 0.035 * Math.sin(3 * t + 1) + (i / n) * 0.05
        const x = cx + rx * wobble * Math.cos(t)
        const y = cy + ry * wobble * Math.sin(t)
        pts.push(`${i ? 'L' : 'M'}${f(x)} ${f(y)}`)
      }
      return pts.join(' ')
    }
  }
}

export type Layout = 'wide' | 'tall'

export interface BoardSize {
  layout: Layout
  /** Board size in board units; the board is drawn at this size and scaled to fit. */
  width: number
  height: number
  scale: number
}

/** Picks a landscape or portrait board for the space available, and how much to scale it. */
export function boardSize(cw: number, ch: number): BoardSize {
  if (cw <= 0 || ch <= 0) return { layout: 'wide', width: 1600, height: 900, scale: 0 }
  const tall = cw / ch < 1
  const width = tall ? 820 : 1600
  const height = Math.round(clamp((width * ch) / cw, tall ? 1000 : 820, tall ? 1600 : 1000))
  return { layout: tall ? 'tall' : 'wide', width, height, scale: Math.min(cw / width, ch / height) }
}
