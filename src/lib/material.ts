import type Anthropic from '@anthropic-ai/sdk'
import JSZip from 'jszip'

/** One piece of study material. A lesson can use several. */
export type Source =
  | { kind: 'pdf'; name: string; data: string; sizeBytes: number; pages?: number; range?: string }
  | { kind: 'text'; name: string; data: string; sizeBytes: number; url?: string }
  | { kind: 'link'; name: string; url: string }
  | { kind: 'topic'; name: string }

export interface Material {
  sources: Source[]
}

const MAX_PDF_BYTES = 30 * 1024 * 1024
const TEXT_EXTENSIONS = ['.txt', '.md', '.markdown', '.csv', '.json', '.html', '.htm', '.tex', '.rst']
const OFFICE_EXTENSIONS = ['.pptx', '.docx']

export const ACCEPT = '.pdf,.pptx,.docx,.txt,.md,.markdown,.tex,.csv,.html,application/pdf,text/*'

export function isSupported(file: File): boolean {
  const name = file.name.toLowerCase()
  return (
    name.endsWith('.pdf') ||
    TEXT_EXTENSIONS.some((ext) => name.endsWith(ext)) ||
    OFFICE_EXTENSIONS.some((ext) => name.endsWith(ext)) ||
    file.type.startsWith('text/')
  )
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

function xmlText(xml: string, tag: string, paragraph: string): string {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const paras = Array.from(doc.getElementsByTagName(paragraph))
  return paras
    .map((p) =>
      Array.from(p.getElementsByTagName(tag))
        .map((t) => t.textContent ?? '')
        .join(''),
    )
    .filter((line) => line.trim())
    .join('\n')
}

const slideNumber = (path: string) => Number(path.match(/(\d+)\.xml$/)?.[1] ?? 0)

/** Pulls the text (and speaker notes) out of a PowerPoint file, slide by slide. */
async function readPptx(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer)
  const slides = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
    .sort((a, b) => slideNumber(a) - slideNumber(b))
  const parts: string[] = []
  for (const path of slides) {
    const n = slideNumber(path)
    const text = xmlText(await zip.file(path)!.async('string'), 'a:t', 'a:p')
    const notesFile = zip.file(`ppt/notesSlides/notesSlide${n}.xml`)
    const notes = notesFile ? xmlText(await notesFile.async('string'), 'a:t', 'a:p') : ''
    parts.push(`## Slide ${n}\n${text}${notes ? `\n\nSpeaker notes:\n${notes}` : ''}`)
  }
  return parts.join('\n\n')
}

async function readDocx(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer)
  const file = zip.file('word/document.xml')
  if (!file) throw new Error('This Word file could not be read.')
  return xmlText(await file.async('string'), 'w:t', 'w:p')
}

export async function readFile(file: File): Promise<Source> {
  if (!isSupported(file)) {
    throw new Error('Please upload a PDF, PowerPoint (.pptx), Word (.docx) or text file.')
  }
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer()
    let pages: number | undefined
    try {
      const { PDFDocument } = await import('pdf-lib')
      pages = (await PDFDocument.load(buffer, { ignoreEncryption: true, updateMetadata: false })).getPageCount()
    } catch {
      pages = undefined
    }
    if (file.size > MAX_PDF_BYTES && !pages) throw new Error('This PDF is larger than 30 MB. Please split it into smaller parts.')
    return { kind: 'pdf', name: file.name, data: toBase64(buffer), sizeBytes: file.size, pages }
  }
  let text: string
  if (name.endsWith('.pptx')) text = await readPptx(await file.arrayBuffer())
  else if (name.endsWith('.docx')) text = await readDocx(await file.arrayBuffer())
  else text = await file.text()
  if (!text.trim()) throw new Error(`"${file.name}" has no text we could read.`)
  return { kind: 'text', name: file.name, data: text, sizeBytes: new Blob([text]).size }
}

/** Parses "1-20, 35, 40-42" into zero-based page indexes. */
export function parseRange(range: string, pageCount: number): number[] {
  const pages = new Set<number>()
  for (const part of range.split(',').map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*(?:-|–|to)\s*(\d+)$/) ?? part.match(/^(\d+)$/)
    if (!m) throw new Error(`"${part}" is not a page range. Use something like 1-20, 35.`)
    const a = Number(m[1])
    const b = Number(m[2] ?? m[1])
    for (let p = Math.min(a, b); p <= Math.max(a, b); p++) if (p >= 1 && p <= pageCount) pages.add(p - 1)
  }
  if (pages.size === 0) throw new Error(`No pages in that range. This PDF has ${pageCount} pages.`)
  return [...pages].sort((x, y) => x - y)
}

function fromBase64(data: string): Uint8Array {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Cuts PDFs down to the chosen page ranges, before anything is sent to the AI. */
export async function applyPageRanges(m: Material): Promise<Material> {
  const sources: Source[] = []
  for (const s of m.sources) {
    if (s.kind !== 'pdf' || !s.range?.trim() || !s.pages) {
      sources.push(s)
      continue
    }
    const { PDFDocument } = await import('pdf-lib')
    const src = await PDFDocument.load(fromBase64(s.data), { ignoreEncryption: true })
    const keep = parseRange(s.range, s.pages)
    const out = await PDFDocument.create()
    for (const page of await out.copyPages(src, keep)) out.addPage(page)
    const bytes = await out.save()
    const data = toBase64(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
    sources.push({ ...s, name: `${s.name} (pages ${s.range.trim()})`, data, sizeBytes: bytes.byteLength, pages: keep.length, range: undefined })
  }
  const big = sources.find((s) => s.kind === 'pdf' && s.sizeBytes > MAX_PDF_BYTES)
  if (big) throw new Error(`"${big.name}" is still larger than 30 MB. Choose fewer pages.`)
  return { sources }
}

/** The API reads up to 600 PDF pages per request; past ~100 pages lessons get slow and costly. */
export const MAX_PAGES = 600
export const MANY_PAGES = 100

export function textSource(text: string): Source {
  return { kind: 'text', name: 'Pasted notes', data: text, sizeBytes: new Blob([text]).size }
}

export function linkSource(raw: string): Source {
  let url: URL
  try {
    url = new URL(raw.trim().startsWith('http') ? raw.trim() : `https://${raw.trim()}`)
  } catch {
    throw new Error('That does not look like a web link.')
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Only http and https links work.')
  return { kind: 'link', name: url.hostname + url.pathname.replace(/\/$/, ''), url: url.href }
}

export function topicSource(topic: string): Source {
  return { kind: 'topic', name: topic.trim() }
}

export const hasLinks = (m: Material) => m.sources.some((s) => s.kind === 'link')
export const isTopicOnly = (m: Material) => m.sources.every((s) => s.kind === 'topic')

export function materialTitle(m: Material): string {
  return m.sources.map((s) => s.name).join(', ')
}

/** Approximate size in bytes, used for cost warnings. */
export function materialBytes(m: Material): number {
  return m.sources.reduce((n, s) => n + ('sizeBytes' in s ? s.sizeBytes : 0), 0)
}

/**
 * The study material as content blocks. The last block is marked for prompt caching,
 * so every follow-up request about the same material is much cheaper.
 */
export function materialBlocks(m: Material): Anthropic.ContentBlockParam[] {
  const blocks: Anthropic.ContentBlockParam[] = []
  const topics = m.sources.filter((s) => s.kind === 'topic').map((s) => s.name)
  for (const s of m.sources) {
    if (s.kind === 'pdf') {
      blocks.push({ type: 'document', title: s.name, source: { type: 'base64', media_type: 'application/pdf', data: s.data } })
    } else if (s.kind === 'text') {
      blocks.push({ type: 'document', title: s.url ?? s.name, source: { type: 'text', media_type: 'text/plain', data: s.data } })
    }
  }
  const intro = topics.length
    ? `The learner wants to learn: ${topics.join('; ')}.` +
      (blocks.length ? ' Use the documents above as the main source.' : ' There are no documents: teach it from your own knowledge.')
    : 'Teach from the documents above.'
  const last = { type: 'text' as const, text: intro, cache_control: { type: 'ephemeral' as const } }
  return [...blocks, last]
}
