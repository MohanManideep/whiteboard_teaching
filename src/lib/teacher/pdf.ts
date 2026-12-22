import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

export interface Line {
  text: string
  size: number
  /** Distance from the bottom of the page. */
  y: number
  page: number
}

export interface PageInfo {
  width: number
  height: number
}

/** Reads the text of a PDF in this browser and turns it into Markdown, with its headings and lists. */
export async function pdfToMarkdown(data: Uint8Array, onPage?: (page: number, of: number) => void): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const task = pdfjs.getDocument({ data })
  const pdf = await task.promise
  const lines: Line[] = []
  const pages: PageInfo[] = []
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      onPage?.(n, pdf.numPages)
      const page = await pdf.getPage(n)
      const [x0, y0, x1, y1] = page.view
      pages.push({ width: x1 - x0, height: y1 - y0 })
      const content = await page.getTextContent()
      lines.push(...toLines(content.items.filter((i): i is TextItem => 'str' in i), n))
      page.cleanup()
    }
  } finally {
    await task.destroy()
  }
  return linesToMarkdown(lines, pages)
}

/** Joins the pieces of text on a page into lines, in reading order. */
export function toLines(items: Pick<TextItem, 'str' | 'transform' | 'width' | 'hasEOL'>[], page: number): Line[] {
  const lines: Line[] = []
  let text = ''
  let size = 0
  let y = 0
  let endX = 0
  const flush = () => {
    if (text.trim()) lines.push({ text: text.replace(/\s+/g, ' ').trim(), size, y, page })
    text = ''
    size = 0
  }
  for (const it of items) {
    const h = Math.hypot(it.transform[2], it.transform[3])
    const [ix, iy] = [it.transform[4], it.transform[5]]
    if (text && Math.abs(iy - y) > Math.max(h, size) * 0.55) flush()
    if (it.str) {
      if (!text) y = iy
      else if (ix - endX > h * 0.18 && !/\s$/.test(text) && !/^\s/.test(it.str)) text += ' '
      text += it.str
      if (it.str.trim()) size = Math.max(size, h)
      endX = ix + it.width
    }
    if (it.hasEOL) flush()
  }
  flush()
  return lines
}

const round = (n: number) => Math.round(n * 2) / 2
const BULLET = /^[•▪◦‣●○■□–\uf0b7\uf0a7➢✓*-]\s*(?=\S)/

export function linesToMarkdown(all: Line[], pages: PageInfo[]): string {
  if (!all.length) return ''
  // The body text is the size most letters are printed in.
  const sizes = new Map<number, number>()
  for (const l of all) sizes.set(round(l.size), (sizes.get(round(l.size)) ?? 0) + l.text.length)
  const body = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0][0]
  // The same words at the top or bottom of several pages are a header or footer.
  const repeated = new Map<string, Set<number>>()
  const bare = (t: string) => t.replace(/\d+/g, '#').toLowerCase()
  const atEdge = (l: Line) => {
    const h = pages[l.page - 1]?.height ?? 800
    return l.y < h * 0.09 || l.y > h * 0.91
  }
  for (const l of all) if (atEdge(l)) repeated.set(bare(l.text), (repeated.get(bare(l.text)) ?? new Set()).add(l.page))
  const lines = all.filter((l) => !(atEdge(l) && ((repeated.get(bare(l.text))?.size ?? 0) >= 3 || /^(?:page\s*)?\d+(?:\s*(?:of|\/)\s*\d+)?$/i.test(l.text))))

  const wordsPerPage = lines.reduce((n, l) => n + l.text.split(' ').length, 0) / Math.max(1, pages.length)
  const slides = pages.length > 1 && pages.filter((p) => p.width > p.height).length > pages.length * 0.6 && wordsPerPage < 170
  const headingSizes = [...new Set(lines.filter((l) => l.size > body * 1.12 && l.text.length < 110).map((l) => round(l.size)))].sort((a, b) => b - a)

  const out: string[] = []
  let para = ''
  const endPara = () => {
    if (para.trim()) out.push(para.trim())
    para = ''
  }
  const add = (t: string) => {
    if (!para) para = t
    else if (/\p{Ll}-$/u.test(para) && /^\p{Ll}/u.test(t)) para = para.slice(0, -1) + t
    else para += ` ${t}`
  }
  let prev: Line | null = null
  let lastHeading: Line | null = null
  const byPage = new Map<number, Line[]>()
  for (const l of lines) byPage.set(l.page, [...(byPage.get(l.page) ?? []), l])

  for (const [, list] of byPage) {
    if (slides) {
      // On a slide the biggest line near the top is its title.
      endPara()
      const top = list.slice(0, 4)
      const biggest = Math.max(...top.map((l) => l.size))
      const at = top.findIndex((l) => l.size >= biggest * 0.98)
      let name = top[at].text
      let end = at + 1
      while (end < top.length && Math.abs(top[end].size - top[at].size) < 0.6 && top[at].size > body * 1.12) name += ` ${top[end++].text}`
      out.push(`## ${name}`)
      list.splice(at, end - at)
      prev = null
    }
    for (let i = 0; i < list.length; i++) {
      const l = list[i]
      const t = l.text
      const gap = prev && prev.page === l.page ? prev.y - l.y : 0
      const level = headingSizes.indexOf(round(l.size))
      const numbered = /^(?:(?:chapter|section|unit|lesson)\s+\d+|\d{1,2}(?:\.\d{1,2}){0,3}\.?\s+\p{Lu})/iu.test(t) && t.length < 70 && !/[.;,]$/.test(t) && gap > l.size * 1.6
      if (!slides && t.length < 110 && /\p{L}{2}/u.test(t) && ((level >= 0 && l.size > body * 1.12) || numbered)) {
        endPara()
        // A heading that runs over two lines stays one heading.
        if (lastHeading && prev === lastHeading && Math.abs(lastHeading.size - l.size) < 0.6 && gap > 0 && gap < l.size * 1.7) out[out.length - 1] += ` ${t}`
        else out.push(`${'#'.repeat(numbered && level < 0 ? 3 : Math.min(4, level + 1))} ${t}`)
        lastHeading = l
        prev = l
        continue
      }
      if (BULLET.test(t) && t.replace(BULLET, '').length > 1) {
        endPara()
        para = `- ${t.replace(BULLET, '')}`
      } else if (/^\d{1,2}[.)]\s+\S/.test(t)) {
        endPara()
        para = t
      } else if (slides) {
        // Slides have one thought per line; a line starting in lower case continues the one before.
        if (para && /^[\p{Ll}(]/u.test(t)) add(t)
        else {
          endPara()
          para = `- ${t}`
        }
      } else {
        const ended = /[.!?:]["”’)]?$/.test(para)
        if (para && prev && (gap > l.size * 1.75 || (prev.page !== l.page && ended))) endPara()
        add(t)
      }
      prev = l
    }
  }
  endPara()
  // List items belong together.
  return out.join('\n\n').replace(/^((?:- |\d{1,2}[.)] ).*)\n\n(?=(?:- |\d{1,2}[.)] ))/gm, '$1\n')
}
