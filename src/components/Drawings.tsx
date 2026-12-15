import { useEffect, useMemo, useRef } from 'react'
import { compile } from '../lib/expr'
import type { BoardItem } from '../lib/schema'
import { useProgress } from '../lib/useProgress'
import { MathText } from './MathText'

type DrawState = 'hidden' | 'drawing' | 'done'

interface Props {
  item: BoardItem
  state: DrawState
  speed: number
  onDone: () => void
}

const W = 400
const H = 240
const PAD = 28
const CURVE_COLORS = ['var(--marker-blue)', 'var(--marker-red)', 'var(--marker-green)', 'var(--marker-black)']

function niceStep(span: number): number {
  const raw = span / 6
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const n = raw / mag
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag
}

const fmt = (v: number) => (Math.abs(v) < 1e-9 ? '0' : Number(v.toPrecision(3)).toString())

/** A graph of one or more functions of x, drawn curve by curve. */
export function Plot({ item, state, speed, onDone }: Props) {
  const plot = useMemo(() => {
    let [x0, x1] = item.x_range?.length === 2 && item.x_range[0] < item.x_range[1] ? item.x_range : [-5, 5]
    if (!isFinite(x0) || !isFinite(x1)) [x0, x1] = [-5, 5]
    const curves = item.items.slice(0, 4).map((src) => {
      try {
        const f = compile(src)
        const pts: [number, number][] = []
        for (let i = 0; i <= 240; i++) {
          const x = x0 + ((x1 - x0) * i) / 240
          pts.push([x, f(x)])
        }
        return { src, pts }
      } catch {
        return { src, pts: [] as [number, number][] }
      }
    })
    // Y range from the finite values, ignoring extreme outliers (e.g. near asymptotes).
    const ys = curves.flatMap((c) => c.pts.map((p) => p[1])).filter((y) => isFinite(y)).sort((a, b) => a - b)
    let y0 = ys.length ? ys[Math.floor(ys.length * 0.02)] : -1
    let y1 = ys.length ? ys[Math.ceil(ys.length * 0.98) - 1] : 1
    if (y1 - y0 < 1e-9) {
      y0 -= 1
      y1 += 1
    }
    const margin = (y1 - y0) * 0.08
    y0 -= margin
    y1 += margin
    const sx = (x: number) => PAD + ((x - x0) / (x1 - x0)) * (W - 2 * PAD)
    const sy = (y: number) => H - PAD - ((y - y0) / (y1 - y0)) * (H - 2 * PAD)
    const paths = curves.map((c) => {
      let d = ''
      let pen = false
      for (const [x, y] of c.pts) {
        if (!isFinite(y) || y < y0 || y > y1) {
          pen = false
          continue
        }
        d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`
        pen = true
      }
      return { src: c.src, d }
    })
    const xs = niceStep(x1 - x0)
    const yst = niceStep(y1 - y0)
    const xticks: number[] = []
    for (let v = Math.ceil(x0 / xs) * xs; v <= x1 + 1e-9; v += xs) xticks.push(v)
    const yticks: number[] = []
    for (let v = Math.ceil(y0 / yst) * yst; v <= y1 + 1e-9; v += yst) yticks.push(v)
    const ax = Math.min(Math.max(0, x0), x1)
    const ay = Math.min(Math.max(0, y0), y1)
    return { paths, xticks, yticks, sx, sy, ax, ay, x0, x1, y0, y1 }
  }, [item.items, item.x_range])

  const p = useProgress((1200 + plot.paths.length * 900) / speed, state !== 'hidden', state === 'done', onDone)
  const per = 1 / Math.max(1, plot.paths.length)

  return (
    <figure className={`b-plot c-${item.color}`}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graph of ${item.items.join(', ')}`}>
        <g className="grid">
          {plot.xticks.map((v) => (
            <line key={`x${v}`} x1={plot.sx(v)} x2={plot.sx(v)} y1={PAD} y2={H - PAD} />
          ))}
          {plot.yticks.map((v) => (
            <line key={`y${v}`} y1={plot.sy(v)} y2={plot.sy(v)} x1={PAD} x2={W - PAD} />
          ))}
        </g>
        <g className="axes">
          <line x1={PAD} x2={W - PAD} y1={plot.sy(plot.ay)} y2={plot.sy(plot.ay)} />
          <line y1={PAD} y2={H - PAD} x1={plot.sx(plot.ax)} x2={plot.sx(plot.ax)} />
          {plot.xticks.map((v) => (
            <text key={`tx${v}`} x={plot.sx(v)} y={Math.min(H - 8, plot.sy(plot.ay) + 14)} textAnchor="middle">
              {fmt(v)}
            </text>
          ))}
          {plot.yticks.map((v) =>
            Math.abs(v - plot.ay) < 1e-9 ? null : (
              <text key={`ty${v}`} x={Math.max(PAD - 4, plot.sx(plot.ax) - 4)} y={plot.sy(v) + 4} textAnchor="end">
                {fmt(v)}
              </text>
            ),
          )}
        </g>
        {plot.paths.map((c, i) => {
          const local = Math.min(1, Math.max(0, (p - i * per) / per))
          return (
            <path
              key={i}
              className="curve"
              d={c.d}
              stroke={CURVE_COLORS[i % CURVE_COLORS.length]}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - local}
            />
          )
        })}
      </svg>
      <figcaption>
        {plot.paths.map((c, i) => (
          <span key={i} className="legend" style={{ color: CURVE_COLORS[i % CURVE_COLORS.length] }}>
            y = {c.src.replace(/^.*=\s*/, '')}
            {!c.d && ' (could not draw)'}
          </span>
        ))}
        {item.text && (
          <span className="b-caption">
            <MathText text={item.text} />
          </span>
        )}
      </figcaption>
    </figure>
  )
}

const TAGS = new Set(['svg', 'g', 'line', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'text', 'tspan', 'defs', 'marker'])
const ATTRS = new Set([
  'viewBox', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'dx', 'dy',
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-weight',
  'text-anchor', 'dominant-baseline', 'transform', 'opacity', 'fill-opacity', 'id', 'refX', 'refY', 'markerWidth',
  'markerHeight', 'orient', 'marker-end', 'marker-start',
])
const COLORS: Record<string, string> = {
  black: 'var(--marker-black)',
  blue: 'var(--marker-blue)',
  red: 'var(--marker-red)',
  green: 'var(--marker-green)',
}

/** Keeps only plain drawing elements and attributes, so model-written SVG can't run scripts or load anything. */
export function sanitizeSvg(src: string): SVGSVGElement | null {
  const doc = new DOMParser().parseFromString(src.trim(), 'image/svg+xml')
  const root = doc.documentElement
  if (root.nodeName !== 'svg' || doc.querySelector('parsererror')) return null
  const clean = (el: Element): Element | null => {
    if (!TAGS.has(el.nodeName)) return null
    const out = document.createElementNS('http://www.w3.org/2000/svg', el.nodeName)
    for (const a of Array.from(el.attributes)) {
      if (!ATTRS.has(a.name)) continue
      let v = a.value
      if (/javascript|data:|url\(\s*[^#\s]/i.test(v)) continue
      if ((a.name === 'stroke' || a.name === 'fill') && COLORS[v]) v = COLORS[v]
      out.setAttribute(a.name, v)
    }
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) out.appendChild(document.createTextNode(child.textContent ?? ''))
      else if (child.nodeType === Node.ELEMENT_NODE) {
        const c = clean(child as Element)
        if (c) out.appendChild(c)
      }
    }
    return out
  }
  const svg = clean(root) as SVGSVGElement | null
  if (!svg) return null
  if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  return svg
}

/** A model-drawn SVG diagram, traced stroke by stroke like a marker on a board. */
export function Sketch({ item, state, speed, onDone }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const svg = useMemo(() => (item.svg ? sanitizeSvg(item.svg) : null), [item.svg])
  const shapes = useMemo(() => (svg ? Array.from(svg.querySelectorAll('line,path,circle,ellipse,rect,polygon,polyline,text')).filter((el) => !el.closest('defs')) : []), [svg])
  const duration = Math.min(8000, 600 + shapes.length * 220) / speed
  const p = useProgress(duration, state !== 'hidden', state === 'done', onDone)

  useEffect(() => {
    if (!host.current || !svg) return
    host.current.replaceChildren(svg)
    svg.setAttribute('role', 'img')
    svg.setAttribute('aria-label', item.text || 'Diagram')
    for (const el of shapes) {
      if (el.nodeName === 'text') continue
      el.setAttribute('pathLength', '1')
      if (!el.getAttribute('stroke') && !el.getAttribute('fill')) el.setAttribute('stroke', 'currentColor')
      if (!el.getAttribute('fill')) el.setAttribute('fill', 'none')
    }
  }, [svg, shapes, item.text])

  // Reveal shapes one after another.
  useEffect(() => {
    const n = shapes.length
    shapes.forEach((el, i) => {
      const local = Math.min(1, Math.max(0, p * n - i))
      if (el.nodeName === 'text') {
        ;(el as SVGElement).style.opacity = String(local)
      } else {
        const s = (el as SVGElement).style
        s.strokeDasharray = '1'
        s.strokeDashoffset = String(1 - local)
        s.fillOpacity = local >= 1 ? '' : '0'
      }
    })
  }, [p, shapes])

  if (!svg) {
    return (
      <p className={`b-text c-${item.color}`}>
        <MathText text={item.text || '(diagram could not be drawn)'} />
      </p>
    )
  }
  return (
    <figure className={`b-sketch c-${item.color}`}>
      <div ref={host} className="sketch-host" />
      {item.text && (
        <figcaption className="b-caption">
          <MathText text={item.text} />
        </figcaption>
      )}
    </figure>
  )
}
