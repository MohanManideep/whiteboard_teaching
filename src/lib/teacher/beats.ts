import type { Action, Beat, MarkerColor, MarkKind, Page } from '../schema'

/** Short ways to write lessons by hand or by rule. */

const base: Action = { type: 'talk', id: '', text: '', svg: '', exprs: [], x_range: [], target: '', mark: 'circle', color: 'black' }

export const talk: Action = base
export const title = (text: string): Action => ({ ...base, type: 'title', id: 'title', text })
export const write = (id: string, text: string, color: MarkerColor = 'black'): Action => ({ ...base, type: 'write', id, text, color })
export const formula = (id: string, text: string, color: MarkerColor = 'blue'): Action => ({ ...base, type: 'formula', id, text, color })
/** Draws parts of a diagram; pass only the shapes, in a 400 by 300 box. */
export const draw = (id: string, shapes: string, caption = ''): Action => ({
  ...base,
  type: 'sketch',
  id,
  text: caption,
  svg: shapes.startsWith('<svg') ? shapes : `<svg viewBox="0 0 400 300">${shapes}</svg>`,
})
export const plot = (id: string, exprs: string[], xRange: [number, number]): Action => ({ ...base, type: 'plot', id, exprs, x_range: xRange })
export const point = (target: string, mark: MarkKind = 'circle', color: MarkerColor = 'red'): Action => ({ ...base, type: 'point', target, mark, color })

export type Line = [say: string, action?: Action]

export interface Check {
  ask: string
  options: string[]
  answer: number
  why: string
}

export function board(name: string, lines: Line[], check?: Check): Page {
  const beats: Beat[] = lines.map(([say, action]) => ({ say, action: action ?? talk }))
  return {
    title: name,
    beats,
    check: check?.ask ?? '',
    options: check?.options ?? [],
    answer: check?.answer ?? 0,
    why: check?.why ?? '',
  }
}
