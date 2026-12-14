import katex from 'katex'
import { useMemo } from 'react'

type Segment = { math: boolean; value: string }

function split(text: string): Segment[] {
  const parts: Segment[] = []
  const re = /\$([^$]+)\$/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ math: false, value: text.slice(last, m.index) })
    parts.push({ math: true, value: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ math: false, value: text.slice(last) })
  return parts
}

export function renderLatex(latex: string, display: boolean): string {
  return katex.renderToString(latex, { displayMode: display, throwOnError: false, strict: false })
}

/** Length used for the writing animation: each math chunk counts as its source length. */
export function visibleLength(text: string): number {
  return split(text).reduce((n, s) => n + s.value.length, 0)
}

/** Text with inline $math$, showing only the first `shown` characters (for the writing effect). */
export function MathText({ text, shown = Infinity }: { text: string; shown?: number }) {
  const segments = useMemo(() => split(text), [text])
  let remaining = shown
  return (
    <>
      {segments.map((seg, i) => {
        if (remaining <= 0) return null
        const take = Math.min(seg.value.length, remaining)
        remaining -= seg.value.length
        if (seg.math) {
          return <span key={i} className="inline-math" dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, false) }} />
        }
        return <span key={i}>{seg.value.slice(0, take)}</span>
      })}
    </>
  )
}
