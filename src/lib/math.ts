import katex from 'katex'

export type Segment = { math: boolean; value: string }

/** Splits text into plain parts and inline $math$ parts. */
export function split(text: string): Segment[] {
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
