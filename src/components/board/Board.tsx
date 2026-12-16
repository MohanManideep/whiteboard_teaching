import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { buildBoard, cleanId, markPath, type BoardElement, type BoardModel, type BoardSize, type Rect } from '../../lib/board'
import type { MarkerColor, MarkKind, Page } from '../../lib/schema'
import { renderLatex, split } from '../../lib/math'
import { PlotFigure, SketchFigure } from './Figures'
import { INK } from './ink'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

interface Placed extends Rect {
  /** The beat that puts it on the board. */
  beat: number
}

interface Mark {
  key: string
  d: string
  kind: MarkKind | 'title'
  color: MarkerColor
  width: number
  beat: number
  /** Part of the beat (0 to 1) during which the mark is drawn. */
  from: number
  to: number
}

/** Where everything that can be pointed at is, in board units. */
function measure(root: HTMLElement, scale: number): Map<string, Placed> {
  const out = new Map<string, Placed>()
  const rr = root.getBoundingClientRect()
  root.querySelectorAll('[data-tid]').forEach((n) => {
    const r = n.getBoundingClientRect()
    if (!r.width && !r.height) return
    const beat = Number(n.closest('[data-beat]')?.getAttribute('data-beat') ?? 0)
    out.set(n.getAttribute('data-tid') ?? '', {
      x: (r.left - rr.left) / scale,
      y: (r.top - rr.top) / scale,
      w: r.width / scale,
      h: r.height / scale,
      beat,
    })
  })
  return out
}

/** Finds what a point beat refers to; if the name doesn't match, the thing written just before. */
function resolveTarget(raw: string, at: number, rects: Map<string, Placed>): Placed | null {
  const t = (raw ?? '').trim().replace(/^#/, '')
  const names: string[] = []
  if (t) {
    names.push(t, cleanId(t))
    const dot = t.indexOf('.')
    if (dot > 0) names.push(`${cleanId(t.slice(0, dot))}.${cleanId(t.slice(dot + 1))}`, cleanId(t.slice(dot + 1)))
  }
  for (const name of names) {
    const r = rects.get(name)
    if (r && r.beat <= at) return r
  }
  const last = cleanId(t.split('.').pop())
  if (last) {
    for (const [k, r] of rects) if (k.endsWith(`.${last}`) && r.beat <= at) return r
  }
  let best: Placed | null = null
  for (const [k, r] of rects) if (!k.includes('.') && r.beat < at && (!best || r.beat >= best.beat)) best = r
  return best
}

function buildMarks(page: Page, model: BoardModel, rects: Map<string, Placed>, width: number, height: number): Mark[] {
  const marks: Mark[] = []
  for (const el of model.text) {
    const r = el.kind === 'title' ? rects.get(el.id) : undefined
    if (r) {
      marks.push({ key: `u-${el.id}`, d: markPath('underline', r, width, height), kind: 'title', color: el.color, width: 5, beat: el.beat, from: 0.8, to: 1 })
    }
  }
  page.beats.forEach((b, i) => {
    const a = b.action
    if (a?.type !== 'point') return
    const r = resolveTarget(a.target, i, rects)
    if (!r) return
    const kind: MarkKind = a.mark ?? 'circle'
    marks.push({
      key: `p-${i}`,
      d: markPath(kind, r, width, height),
      kind,
      color: a.color ?? 'red',
      width: kind === 'highlight' ? clamp(r.h * 0.8, 24, 90) : 5,
      beat: i,
      from: 0.05,
      to: 0.75,
    })
  })
  return marks
}

/**
 * Shrinks the writing until it fits its part of the board; long formulas shrink to the column width.
 * On a portrait board with a drawing, the notes may take up to `share` of the height.
 */
function fitText(root: HTMLElement, col: HTMLElement, share: number) {
  root.style.setProperty('--fit', '1')
  const formulas = Array.from(col.querySelectorAll<HTMLElement>('.wb-formula'))
  for (const f of formulas) f.style.setProperty('--fs', '1')
  for (const f of formulas) {
    const ink = f.firstElementChild as HTMLElement | null
    const avail = f.clientWidth
    if (ink && avail > 0 && ink.offsetWidth > avail) f.style.setProperty('--fs', String(Math.max(0.4, (avail / ink.offsetWidth) * 0.97)))
  }
  const cs = getComputedStyle(root)
  const inner = root.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
  const limit = () => (share < 1 ? inner * share : col.clientHeight)
  // Math can poke a few pixels out of its line, so allow a little.
  const overflows = () => col.scrollHeight > limit() + 6 || col.scrollWidth > col.clientWidth + 6
  let fit = 1
  for (let i = 0; i < 14 && overflows(); i++) {
    fit *= 0.92
    root.style.setProperty('--fit', fit.toFixed(3))
  }
}

/** Where the marker tip should be now, in board units: the end of the writing, the edge of a formula, or along a stroke. */
function penTarget(root: HTMLElement, scale: number): { x: number; y: number } | null {
  const rr = root.getBoundingClientRect()
  const caret = root.querySelector('[data-pen-caret]')
  if (caret) {
    const r = caret.getBoundingClientRect()
    return { x: (r.left - rr.left) / scale, y: (r.top + r.height * 0.78 - rr.top) / scale }
  }
  const wipe = root.querySelector<HTMLElement>('[data-pen-wipe]')
  if (wipe) {
    const f = Number(wipe.dataset.penWipe)
    const r = wipe.getBoundingClientRect()
    return { x: (r.left + r.width * f - rr.left) / scale, y: (r.top + r.height * 0.62 - rr.top) / scale }
  }
  const shape = root.querySelector<SVGGraphicsElement>('[data-pen-frac]')
  if (shape) {
    const f = Number(shape.getAttribute('data-pen-frac'))
    const svg = shape.ownerSVGElement
    if (shape instanceof SVGGeometryElement && svg) {
      try {
        const pt = shape.getPointAtLength(shape.getTotalLength() * f)
        const m = shape.getCTM()
        const p = m ? pt.matrixTransform(m) : pt
        const sr = svg.getBoundingClientRect()
        return { x: (sr.left - rr.left) / scale + p.x, y: (sr.top - rr.top) / scale + p.y }
      } catch {
        // fall through to the box
      }
    }
    const r = shape.getBoundingClientRect()
    return { x: (r.left + r.width * f - rr.left) / scale, y: (r.top + r.height * 0.8 - rr.top) / scale }
  }
  return null
}

interface Seg {
  math: boolean
  value: string
  html: string
  chars: string[]
  w: number
}

/** Text written out letter by letter; the part not yet written keeps its space so nothing moves. */
function RevealText({ text, p }: { text: string; p: number }) {
  const segs = useMemo<Seg[]>(
    () =>
      split(text).map((s) =>
        s.math
          ? { math: true, value: s.value, html: renderLatex(s.value, false), chars: [], w: Math.max(2, Math.ceil(s.value.length / 2)) }
          : { math: false, value: s.value, html: '', chars: Array.from(s.value), w: Array.from(s.value).length },
      ),
    [text],
  )
  const math = (s: Seg, i: number, style?: CSSProperties, wipe?: number) => (
    <span
      key={i}
      className="inline-math"
      style={style}
      data-pen-wipe={wipe === undefined ? undefined : wipe.toFixed(4)}
      dangerouslySetInnerHTML={{ __html: s.html }}
    />
  )
  if (p >= 1) return <>{segs.map((s, i) => (s.math ? math(s, i) : <span key={i}>{s.value}</span>))}</>
  if (p <= 0) return <span className="ink-hidden">{segs.map((s, i) => (s.math ? math(s, i) : <span key={i}>{s.value}</span>))}</span>
  const total = segs.reduce((n, s) => n + s.w, 0)
  let budget = p * total
  let caret = false
  const out: ReactNode[] = []
  segs.forEach((s, i) => {
    const take = clamp(budget, 0, s.w)
    budget -= s.w
    if (s.math) {
      const f = take / s.w
      if (f <= 0) out.push(math(s, i, { visibility: 'hidden' }))
      else if (f >= 1) out.push(math(s, i))
      else {
        out.push(math(s, i, { clipPath: `inset(-30% ${((1 - f) * 100).toFixed(1)}% -30% -5%)` }, f))
        caret = true
      }
      return
    }
    const whole = Math.floor(take)
    const frac = take - whole
    if (whole > 0) out.push(<span key={`${i}v`}>{s.chars.slice(0, whole).join('')}</span>)
    if (!caret && take > 0 && take < s.w) {
      out.push(<span key="caret" data-pen-caret="" className="wb-caret" />)
      caret = true
    }
    if (whole < s.chars.length) {
      out.push(
        <span key={`${i}p`} style={{ opacity: take > 0 ? frac : 0 }}>
          {s.chars[whole]}
        </span>,
      )
      if (whole + 1 < s.chars.length) {
        out.push(
          <span key={`${i}h`} className="ink-hidden">
            {s.chars.slice(whole + 1).join('')}
          </span>,
        )
      }
    }
  })
  return <>{out}</>
}

const BULLET = /^\s*[-*•]\s+/

const TextItem = memo(function TextItem({ el, p }: { el: BoardElement; p: number }) {
  if (el.kind === 'formula') return <FormulaItem el={el} p={p} />
  if (el.kind === 'title') {
    return (
      <h2 className="wb-title" data-beat={el.beat} style={{ color: INK[el.color] }}>
        <span data-tid={el.id}>
          <RevealText text={el.text} p={Math.min(1, p / 0.78)} />
        </span>
      </h2>
    )
  }
  const bullet = BULLET.test(el.text)
  return (
    <div className={`wb-note ${bullet ? 'bullet' : ''}`} data-beat={el.beat} style={{ color: INK[el.color] }}>
      <span data-tid={el.id}>
        <RevealText text={bullet ? el.text.replace(BULLET, '• ') : el.text} p={p} />
      </span>
    </div>
  )
})

function FormulaItem({ el, p }: { el: BoardElement; p: number }) {
  const html = useMemo(() => renderLatex(el.text.trim().replace(/^\$+|\$+$/g, ''), true), [el.text])
  const drawing = p > 0 && p < 1
  return (
    <div className="wb-formula" data-beat={el.beat} style={{ color: INK[el.color] }}>
      <span
        data-tid={el.id}
        className="wb-formula-ink"
        style={{
          visibility: p > 0 ? undefined : 'hidden',
          clipPath: drawing ? `inset(-25% ${((1 - p) * 100).toFixed(1)}% -25% -4%)` : undefined,
        }}
        data-pen-wipe={drawing ? p.toFixed(4) : undefined}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}

/** A hand-drawn circle, underline, arrow, tick or highlight, drawn with the marker. */
const MarkStroke = memo(function MarkStroke({ mark, p }: { mark: Mark; p: number }) {
  const ref = useRef<SVGPathElement>(null)
  const len = useRef(0)
  useLayoutEffect(() => {
    try {
      len.current = ref.current?.getTotalLength() ?? 0
    } catch {
      len.current = 0
    }
  }, [mark.d])
  useLayoutEffect(() => {
    const n = ref.current
    if (!n) return
    const L = len.current || 1
    if (p >= 1) {
      n.style.strokeDasharray = ''
      n.style.strokeDashoffset = ''
    } else {
      n.style.strokeDasharray = `${L} ${L}`
      n.style.strokeDashoffset = String(L * (1 - p))
    }
  }, [p, mark.d])
  return (
    <path
      ref={ref}
      d={mark.d}
      className={`wb-mark ${mark.kind}`}
      stroke={mark.kind === 'highlight' ? '#fde047' : INK[mark.color]}
      strokeWidth={mark.width}
      visibility={p > 0 ? 'visible' : 'hidden'}
      data-pen-frac={p > 0 && p < 1 ? p.toFixed(4) : undefined}
    />
  )
})

/** The marker in the teacher's hand; its tip is at the element's origin. */
function Pen({ ref, color }: { ref: Ref<HTMLDivElement>; color: MarkerColor }) {
  return (
    <div ref={ref} className="wb-pen" style={{ '--pen': INK[color] } as CSSProperties} aria-hidden>
      <svg width="40" height="200" viewBox="0 0 40 200">
        <path d="M20 199 L15.5 186 L24.5 186 Z" fill="var(--pen)" />
        <path d="M12 150 L28 150 L25 187 L15 187 Z" fill="#9ca3af" />
        <rect x="8" y="26" width="24" height="128" rx="7" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect x="12" y="66" width="16" height="50" rx="3" fill="var(--pen)" />
        <rect x="7" y="0" width="26" height="42" rx="8" fill="var(--pen)" />
        <rect x="11" y="6" width="5" height="30" rx="2.5" fill="#fff" opacity="0.35" />
      </svg>
    </div>
  )
}

export interface BoardProps {
  page: Page
  /** The beat being played. Earlier beats are complete; page.beats.length means the whole board. */
  beat: number
  /** How far the current beat's board action has got, 0 to 1. */
  t: number
  size: BoardSize
  pen?: boolean
}

/** One classroom whiteboard: notes on one side, a diagram or graph on the other, marks drawn on top. */
export function Board({ page, beat, t, size, pen = true }: BoardProps) {
  const { layout, width, height, scale } = size
  const model = useMemo(() => buildBoard(page), [page])
  const root = useRef<HTMLDivElement>(null)
  const textCol = useRef<HTMLDivElement>(null)
  const penEl = useRef<HTMLDivElement>(null)
  const [fonts, setFonts] = useState(0)
  const [rects, setRects] = useState<Map<string, Placed>>(() => new Map())
  const hasFig = model.figures.length > 0

  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFonts((n) => n + 1))
    return () => {
      alive = false
    }
  }, [])

  useLayoutEffect(() => {
    const r = root.current
    const col = textCol.current
    if (!r || !col || scale <= 0) return
    fitText(r, col, layout === 'tall' && hasFig ? 0.62 : 1)
    setRects(measure(r, scale))
  }, [model, layout, width, height, scale, fonts, hasFig])

  // The marker follows whatever is being written or drawn, and is put down while the teacher just talks.
  useEffect(() => {
    const r = root.current
    const p = penEl.current
    if (!pen || !r || !p || scale <= 0) return
    let raf = 0
    let x = width * 0.8
    let y = height * 0.92
    let shown = false
    let seen = 0
    const tick = (now: number) => {
      const target = penTarget(r, scale)
      if (target) {
        if (!shown) {
          if (!seen) {
            x = target.x + 90
            y = target.y + 140
          }
          p.classList.add('on')
          shown = true
        }
        x += (target.x - x) * 0.3
        y += (target.y - y) * 0.3
        seen = now
      } else if (shown && now - seen > 900) {
        p.classList.remove('on')
        shown = false
      }
      p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pen, scale, width, height])

  const marks = useMemo(() => buildMarks(page, model, rects, width, height), [page, model, rects, width, height])
  const progressOf = (b: number) => (b < beat ? 1 : b === beat ? t : 0)
  const markProgress = (m: Mark) => (m.beat < beat ? 1 : m.beat === beat ? clamp((t - m.from) / (m.to - m.from), 0, 1) : 0)
  const penInk = page.beats[beat]?.action?.color ?? 'black'

  return (
    <div
      ref={root}
      className={`wb-board ${layout} ${hasFig ? 'has-fig' : ''}`}
      style={{ width, height, transform: `scale(${scale})` }}
      aria-label={page.title}
    >
      <div className="wb-text" ref={textCol}>
        {model.text.map((el) => (
          <TextItem key={el.id} el={el} p={progressOf(el.beat)} />
        ))}
      </div>
      {hasFig && (
        <div className="wb-figs">
          {model.figures.map((el) =>
            el.kind === 'plot' ? (
              <PlotFigure key={el.id} el={el} p={progressOf(el.beat)} />
            ) : (
              <SketchFigure key={el.id} el={el} beat={beat} t={el.parts.some((part) => part.beat === beat) ? t : 0} />
            ),
          )}
        </div>
      )}
      <svg className="wb-marks" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
        {marks.map((m) => (
          <MarkStroke key={m.key} mark={m} p={markProgress(m)} />
        ))}
      </svg>
      {pen && <Pen ref={penEl} color={penInk} />}
    </div>
  )
}
