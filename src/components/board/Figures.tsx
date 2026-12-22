import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { cleanId, type BoardElement } from '../../lib/board'
import { compile } from '../../lib/expr'
import { curveLabel } from '../../lib/algebra'
import type { MarkerColor } from '../../lib/schema'
import { MathText } from '../MathText'
import { INK, inkName } from './ink'

const NS = 'http://www.w3.org/2000/svg'
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

const TAGS = new Set(['svg', 'g', 'line', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'text', 'tspan'])
const ATTRS = new Set([
  'viewBox', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points', 'dx', 'dy',
  'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-size', 'font-weight',
  'text-anchor', 'dominant-baseline', 'transform', 'opacity', 'fill-opacity', 'id', 'marker-end', 'marker-start',
])
const COLOR = /^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([\d.,\s%]+\)|hsla?\([\d.,\s%deg]+\))$/i
const UNSAFE = /javascript:|data:|url\(|expression\(|[<>]/i
const SHAPES = 'line,path,circle,ellipse,rect,polygon,polyline,text'

/**
 * Keeps only plain drawing elements and attributes, so model-written SVG can't run scripts or load anything.
 * Named marker colours become our ink colours; arrow markers are noted and replaced by our own.
 */
function sanitizeSvg(src: string): SVGSVGElement | null {
  const text = src.trim()
  if (!text) return null
  // The HTML parser is forgiving about small XML mistakes and never runs anything.
  const doc = new DOMParser().parseFromString(/^<svg[\s>]/i.test(text) ? text : `<svg>${text}</svg>`, 'text/html')
  const root = doc.body.querySelector('svg')
  if (!root) return null
  const clean = (el: Element): Element | null => {
    const tag = el.localName
    if (!TAGS.has(tag)) return null
    const out = document.createElementNS(NS, tag)
    for (const a of Array.from(el.attributes)) {
      const name = a.name
      if (!ATTRS.has(name)) continue
      const v = a.value.trim()
      if (name === 'marker-end' || name === 'marker-start') {
        if (/url\(\s*#/.test(v)) out.setAttribute(`data-${name}`, '1')
        continue
      }
      if (UNSAFE.test(v)) continue
      if (name === 'stroke' || name === 'fill') {
        const ink = inkName(v)
        if (ink) out.setAttribute(name, INK[ink])
        else if (COLOR.test(v)) out.setAttribute(name, v)
        continue
      }
      out.setAttribute(name, v)
    }
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (tag === 'text' || tag === 'tspan') out.appendChild(document.createTextNode(child.textContent ?? ''))
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const c = clean(child as Element)
        if (c) out.appendChild(c)
      }
    }
    return out
  }
  return clean(root) as SVGSVGElement | null
}

interface Shape {
  node: SVGGraphicsElement
  kind: 'stroke' | 'fill' | 'text'
  len: number
  weight: number
  arrow: string | null
}

interface Part {
  beat: number
  color: MarkerColor
  g: SVGGElement
  shapes: Shape[]
  total: number
}

interface Sketch {
  svg: SVGSVGElement
  parts: Part[]
  empty: boolean
}

function arrowDefs(): SVGDefsElement {
  const defs = document.createElementNS(NS, 'defs')
  for (const [name, hex] of Object.entries(INK)) {
    const m = document.createElementNS(NS, 'marker')
    m.setAttribute('id', `wb-arrow-${name}`)
    m.setAttribute('viewBox', '0 0 10 10')
    m.setAttribute('refX', '8.5')
    m.setAttribute('refY', '5')
    m.setAttribute('markerWidth', '6')
    m.setAttribute('markerHeight', '6')
    m.setAttribute('orient', 'auto-start-reverse')
    const p = document.createElementNS(NS, 'path')
    p.setAttribute('d', 'M1.5 1.5 L8.5 5 L1.5 8.5')
    p.setAttribute('fill', 'none')
    p.setAttribute('stroke', hex)
    p.setAttribute('stroke-width', '1.6')
    p.setAttribute('stroke-linecap', 'round')
    p.setAttribute('stroke-linejoin', 'round')
    m.appendChild(p)
    defs.appendChild(m)
  }
  return defs
}

/** Builds one SVG from all the parts of a diagram; each part is a group shown in its own beat. */
function buildSketch(el: BoardElement): Sketch {
  const svg = document.createElementNS(NS, 'svg')
  let viewBox = '0 0 400 300'
  const content = document.createElementNS(NS, 'g')
  content.setAttribute('data-tid', el.id)
  content.setAttribute('data-beat', String(el.beat))
  const parts: Part[] = []
  let empty = true
  el.parts.forEach((part, i) => {
    const clean = sanitizeSvg(part.svg)
    const g = document.createElementNS(NS, 'g')
    g.setAttribute('data-beat', String(part.beat))
    g.style.color = INK[part.color]
    if (clean) {
      const vb = clean.getAttribute('viewBox')
      if (i === 0 && vb && vb.trim().split(/[\s,]+/).map(Number).every(isFinite) && vb.trim().split(/[\s,]+/).length === 4) viewBox = vb
      g.append(...Array.from(clean.childNodes))
    }
    g.querySelectorAll('[id]').forEach((n) => {
      n.setAttribute('data-tid', `${el.id}.${cleanId(n.getAttribute('id') ?? '')}`)
      n.removeAttribute('id')
    })
    if (g.querySelector(SHAPES)) empty = false
    content.appendChild(g)
    parts.push({ beat: part.beat, color: part.color, g, shapes: [], total: 0 })
  })
  svg.setAttribute('viewBox', viewBox)
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  svg.append(arrowDefs(), content)
  return { svg, parts, empty }
}

/** Works out how long each stroke is, once the drawing is in the page. */
function prepare(parts: Part[]) {
  for (const part of parts) {
    part.shapes = Array.from(part.g.querySelectorAll<SVGGraphicsElement>(SHAPES)).map((node) => {
      const tag = node.localName
      const stroke = node.getAttribute('stroke')
      const fill = node.getAttribute('fill')
      if (tag === 'text') {
        if (!fill) node.setAttribute('fill', stroke && stroke !== 'none' ? stroke : 'currentColor')
        node.removeAttribute('stroke')
      } else if (!stroke && !fill) {
        node.setAttribute('stroke', 'currentColor')
        node.setAttribute('fill', 'none')
      } else if (stroke && !fill) {
        node.setAttribute('fill', 'none')
      }
      const hasStroke = tag !== 'text' && (node.getAttribute('stroke') ?? 'none') !== 'none'
      const kind: Shape['kind'] = tag === 'text' ? 'text' : hasStroke ? 'stroke' : 'fill'
      let len = 0
      if (kind === 'stroke') {
        try {
          len = (node as SVGGeometryElement).getTotalLength()
        } catch {
          len = 0
        }
      }
      const weight =
        kind === 'text' ? 30 + 9 * (node.textContent ?? '').trim().length : kind === 'fill' ? 30 : clamp(len, 30, 700)
      let arrow: string | null = null
      if (node.hasAttribute('data-marker-end') || node.hasAttribute('data-marker-start')) {
        arrow = `url(#wb-arrow-${inkName(node.getAttribute('stroke')) ?? part.color})`
      }
      return { node, kind, len, weight, arrow }
    })
    part.total = part.shapes.reduce((n, s) => n + s.weight + GAP, 0)
  }
}

/** A short pen lift between strokes. */
const GAP = 14

function showShape(s: Shape, local: number) {
  const n = s.node
  const st = n.style
  if (local <= 0) {
    st.visibility = 'hidden'
    n.removeAttribute('data-pen-frac')
    return
  }
  st.visibility = ''
  if (s.kind === 'stroke') {
    if (local >= 1) {
      st.strokeDasharray = ''
      st.strokeDashoffset = ''
      st.fillOpacity = ''
    } else {
      st.strokeDasharray = `${s.len} ${s.len}`
      st.strokeDashoffset = String(s.len * (1 - local))
      st.fillOpacity = '0'
    }
  } else {
    st.opacity = local >= 1 ? '' : String(local)
  }
  if (s.arrow) {
    const end = n.hasAttribute('data-marker-end')
    const start = n.hasAttribute('data-marker-start')
    if (local >= 1) {
      if (end) n.setAttribute('marker-end', s.arrow)
      if (start) n.setAttribute('marker-start', s.arrow)
    } else {
      n.removeAttribute('marker-end')
      n.removeAttribute('marker-start')
    }
  }
  if (local < 1) n.setAttribute('data-pen-frac', local.toFixed(4))
  else n.removeAttribute('data-pen-frac')
}

/** Shows each part as far as the lesson has got: earlier parts whole, the current one stroke by stroke. */
function drawParts(parts: Part[], beat: number, t: number) {
  for (const part of parts) {
    const pp = part.beat < beat ? 1 : part.beat === beat ? t : 0
    part.g.style.visibility = pp > 0 ? '' : 'hidden'
    const reach = pp * part.total
    let at = 0
    for (const s of part.shapes) {
      showShape(s, pp >= 1 ? 1 : clamp((reach - at) / s.weight, 0, 1))
      at += s.weight + GAP
    }
  }
}

/** A teacher's quick sketch, drawn stroke by stroke, part by part over several beats. */
export const SketchFigure = memo(function SketchFigure({ el, beat, t }: { el: BoardElement; beat: number; t: number }) {
  const host = useRef<HTMLDivElement>(null)
  const sketch = useMemo(() => buildSketch(el), [el])
  useLayoutEffect(() => {
    host.current?.replaceChildren(sketch.svg)
    prepare(sketch.parts)
  }, [sketch])
  useLayoutEffect(() => drawParts(sketch.parts, beat, t), [sketch, beat, t])
  const labelShown = beat > el.beat || (beat === el.beat && t >= 0.6)
  return (
    <figure className="wb-figure wb-sketch" data-beat={el.beat}>
      <div ref={host} className="wb-svg-host" role="img" aria-label={el.text || 'Diagram'} hidden={sketch.empty} />
      {(el.text || sketch.empty) && (
        <figcaption className={labelShown ? 'shown' : ''}>
          <MathText text={el.text || '(diagram)'} />
        </figcaption>
      )}
    </figure>
  )
})

const PW = 400
const PH = 260
const PAD = 30
const CURVE_INK: MarkerColor[] = ['blue', 'red', 'green', 'black']

function niceStep(span: number): number {
  const raw = span / 6
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const n = raw / mag
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag
}

const fmt = (v: number) => (Math.abs(v) < 1e-9 ? '0' : Number(v.toPrecision(3)).toString())

function plotGeometry(exprs: string[], xRange: number[]) {
  let [x0, x1] = xRange.length === 2 && xRange[0] < xRange[1] ? xRange : [-5, 5]
  if (!isFinite(x0) || !isFinite(x1)) [x0, x1] = [-5, 5]
  const curves = exprs.slice(0, 3).map((src) => {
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
  const ys = curves
    .flatMap((c) => c.pts.map((p) => p[1]))
    .filter((y) => isFinite(y))
    .sort((a, b) => a - b)
  let y0 = ys.length ? ys[Math.floor(ys.length * 0.02)] : -1
  let y1 = ys.length ? ys[Math.ceil(ys.length * 0.98) - 1] : 1
  if (y1 - y0 < 1e-9) {
    y0 -= 1
    y1 += 1
  }
  const margin = (y1 - y0) * 0.08
  y0 -= margin
  y1 += margin
  const sx = (x: number) => PAD + ((x - x0) / (x1 - x0)) * (PW - 2 * PAD)
  const sy = (y: number) => PH - PAD - ((y - y0) / (y1 - y0)) * (PH - 2 * PAD)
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
  return { paths, xticks, yticks, sx, sy, ax, ay }
}

/** A graph: the axes appear, then each curve is traced with the marker. */
export const PlotFigure = memo(function PlotFigure({ el, p }: { el: BoardElement; p: number }) {
  const plot = useMemo(() => plotGeometry(el.exprs, el.xRange), [el.exprs, el.xRange])
  const refs = useRef<(SVGPathElement | null)[]>([])
  const lens = useRef<number[]>([])
  const n = plot.paths.length
  const axes = clamp(p / 0.2, 0, 1)
  const curveP = (i: number) => (n ? clamp(((p - 0.2) / 0.8) * n - i, 0, 1) : 0)

  useLayoutEffect(() => {
    lens.current = refs.current.map((r) => {
      try {
        return r?.getTotalLength() ?? 0
      } catch {
        return 0
      }
    })
  }, [plot])

  useLayoutEffect(() => {
    plot.paths.forEach((_, i) => {
      const node = refs.current[i]
      if (!node) return
      const local = curveP(i)
      const len = lens.current[i] || 1
      node.style.visibility = local > 0 ? '' : 'hidden'
      if (local >= 1) {
        node.style.strokeDasharray = ''
        node.style.strokeDashoffset = ''
      } else {
        node.style.strokeDasharray = `${len} ${len}`
        node.style.strokeDashoffset = String(len * (1 - local))
      }
      if (local > 0 && local < 1) node.setAttribute('data-pen-frac', local.toFixed(4))
      else node.removeAttribute('data-pen-frac')
    })
  })

  return (
    <figure className="wb-figure wb-plot" data-beat={el.beat} style={{ visibility: p > 0 ? undefined : 'hidden' }}>
      <div className="wb-svg-host">
        <svg viewBox={`0 0 ${PW} ${PH}`} role="img" aria-label={`Graph of ${el.exprs.join(', ')}`}>
          <g className="grid" style={{ opacity: axes }}>
            {plot.xticks.map((v) => (
              <line key={`x${v}`} x1={plot.sx(v)} x2={plot.sx(v)} y1={PAD} y2={PH - PAD} />
            ))}
            {plot.yticks.map((v) => (
              <line key={`y${v}`} y1={plot.sy(v)} y2={plot.sy(v)} x1={PAD} x2={PW - PAD} />
            ))}
          </g>
          <g className="axes" style={{ opacity: axes }}>
            <line x1={PAD} x2={PW - PAD} y1={plot.sy(plot.ay)} y2={plot.sy(plot.ay)} />
            <line y1={PAD} y2={PH - PAD} x1={plot.sx(plot.ax)} x2={plot.sx(plot.ax)} />
            {plot.xticks.map((v) => (
              <text key={`tx${v}`} x={plot.sx(v)} y={Math.min(PH - 8, plot.sy(plot.ay) + 15)} textAnchor="middle">
                {fmt(v)}
              </text>
            ))}
            {plot.yticks.map((v) =>
              Math.abs(v - plot.ay) < 1e-9 ? null : (
                <text key={`ty${v}`} x={Math.max(PAD - 4, plot.sx(plot.ax) - 5)} y={plot.sy(v) + 4} textAnchor="end">
                  {fmt(v)}
                </text>
              ),
            )}
          </g>
          <g data-tid={el.id} data-beat={el.beat}>
          {plot.paths.map((c, i) => (
            <path
              key={i}
              ref={(node) => {
                refs.current[i] = node
              }}
              className="curve"
              d={c.d}
              stroke={INK[CURVE_INK[i % CURVE_INK.length]]}
            />
          ))}
          </g>
        </svg>
      </div>
      <figcaption>
        {plot.paths.map((c, i) => (
          <span key={i} className={`legend ${curveP(i) >= 1 ? 'shown' : ''}`} style={{ color: INK[CURVE_INK[i % CURVE_INK.length]] }}>
            <MathText text={curveLabel(c.src)} />
            {!c.d && ' (could not draw)'}
          </span>
        ))}
        {el.text && (
          <span className={`legend ${p >= 1 ? 'shown' : ''}`}>
            <MathText text={el.text} />
          </span>
        )}
      </figcaption>
    </figure>
  )
})
