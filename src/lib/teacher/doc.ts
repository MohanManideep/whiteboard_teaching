import type { Material } from '../material'
import { capital, clean, detectLanguage, gist, keyPhrases, keyStems, sentences, words } from './text'

export type Block =
  | { kind: 'para'; text: string }
  | { kind: 'list'; items: string[]; ordered: boolean; lead: string }
  | { kind: 'formula'; tex: string }

export interface Section {
  title: string
  /** Heading depth: 1 is the biggest. */
  level: number
  blocks: Block[]
}

/** Study material as the built-in teacher reads it. */
export interface Doc {
  title: string
  language: string
  sections: Section[]
}

/** A topic of the course and the sections that teach it. */
export interface TopicPlan {
  title: string
  description: string
  sections: Section[]
}

const LIST = /^\s*(?:([-*•▪◦‣●○–])|(\d{1,2})[.)])\s+(.+)$/
const NOT_TEACHING =
  /^(references|bibliography|further reading|external links|see also|notes|footnotes|citations|sources|works cited|contents|table of contents|index|acknowledge?ments?|appendix.*|about the authors?|gallery|other websites|related pages|questions\??|thank you.*|agenda|outline|copyright.*)$/i

export const blockText = (b: Block) => (b.kind === 'para' ? b.text : b.kind === 'list' ? b.items.join('. ') : '')
export const sectionText = (s: Section) => s.blocks.map(blockText).filter(Boolean).join('\n')
const size = (s: Section) => words(sectionText(s)).length + s.blocks.filter((b) => b.kind === 'formula').length * 15

/** Reads Markdown-like text into sections. Plain notes work too: short lines on their own count as headings. */
export function parseSections(text: string, fallbackTitle: string): Section[] {
  const sections: Section[] = []
  let current: Section = { title: fallbackTitle, level: 1, blocks: [] }
  let para: string[] = []
  let list: { items: string[]; ordered: boolean; lead: string } | null = null
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const hasHeadings = lines.some((l) => /^#{1,6}\s+\S/.test(l))
  const endPara = () => {
    const t = clean(para.join(' '))
    para = []
    if (t) current.blocks.push({ kind: 'para', text: t })
  }
  const endList = () => {
    if (list?.items.length) current.blocks.push({ kind: 'list', ...list })
    list = null
  }
  const open = (title: string, level: number) => {
    endPara()
    endList()
    if (current.blocks.length || sections.length || current.title !== fallbackTitle) sections.push(current)
    current = { title: clean(title).replace(/[:.]$/, ''), level, blocks: [] }
  }
  let skipping = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const t = line.trim()
    if (/^(```|~~~)/.test(t)) {
      skipping = !skipping
      continue
    }
    if (skipping) continue
    if (!t) {
      endPara()
      continue
    }
    const h = t.match(/^(#{1,6})\s+(.+?)\s*#*$/)
    if (h) {
      open(h[2], h[1].length)
      continue
    }
    if (/^([-*_=]\s*){3,}$/.test(t) || /^\|/.test(t) || /^!\[/.test(t)) continue
    const display = t.match(/^\$\$(.+)\$\$$/) ?? t.match(/^\\\[(.+)\\\]$/)
    if (display) {
      endPara()
      endList()
      current.blocks.push({ kind: 'formula', tex: display[1].trim() })
      continue
    }
    const item = t.match(LIST)
    if (item) {
      let lead = ''
      if (para.length) {
        lead = clean(para.join(' '))
        endPara()
      } else {
        const last = current.blocks[current.blocks.length - 1]
        if (!list && last?.kind === 'para' && last.text.endsWith(':')) lead = last.text
      }
      list ??= { items: [], ordered: !!item[2], lead }
      const c = clean(item[3])
      if (c) list.items.push(c)
      continue
    }
    if (list && /^\s{2,}/.test(line)) {
      list.items[list.items.length - 1] += ` ${clean(t)}`
      continue
    }
    if (!hasHeadings && !para.length && t.length <= 70 && !/[.,;!?]$/.test(t) && words(t).length <= 9 && !(lines[i - 1] ?? '').trim()) {
      const next = lines.slice(i + 1).find((l) => l.trim())
      if (next && !(/\$|=/.test(t)) && (LIST.test(next) || next.trim().length > t.length + 15)) {
        open(t, 2)
        continue
      }
    }
    endList()
    para.push(t)
  }
  endPara()
  endList()
  sections.push(current)
  // "Slide 4" says nothing: use the slide's first line as its title.
  for (const s of sections) {
    if (!/^(slide|page)\s+\d+$/i.test(s.title)) continue
    const first = s.blocks[0]
    if (first?.kind === 'para') {
      const [title, ...rest] = first.text.length <= 80 ? [first.text] : [gist(first.text, 50), first.text]
      s.title = title
      if (rest.length) s.blocks[0] = { kind: 'para', text: rest[0] }
      else s.blocks.shift()
    }
  }
  return sections.filter((s) => !NOT_TEACHING.test(s.title.trim()))
}

/** Long text without headings is cut into parts of a few paragraphs, each named after what it talks about. */
function splitLong(s: Section, language: string): Section[] {
  if (size(s) < 520 || s.blocks.length < 4) return [s]
  const out: Section[] = []
  let part: Section = { ...s, blocks: [] }
  for (const b of s.blocks) {
    part.blocks.push(b)
    if (size(part) >= 260) {
      out.push(part)
      part = { ...s, blocks: [] }
    }
  }
  if (part.blocks.length) {
    if (size(part) < 90 && out.length) out[out.length - 1].blocks.push(...part.blocks)
    else out.push(part)
  }
  const used = new Set<string>()
  return out.map((p, i) => {
    if (i === 0) return p
    const name = keyPhrases(sectionText(p), language).find((k) => !used.has(k.text) && k.text.toLowerCase() !== s.title.toLowerCase())
    if (name) used.add(name.text)
    return { ...p, title: name ? `${s.title}: ${name.text}` : `${s.title}, part ${i + 1}` }
  })
}

/** Everything the material says, as sections. PDFs need their text read out first (see pdf.ts). */
export function readMaterial(m: Material): Doc {
  const sections: Section[] = []
  let title = ''
  let all = ''
  for (const s of m.sources) {
    const text = s.kind === 'text' ? s.data : s.kind === 'pdf' ? (s.text ?? '') : ''
    if (!text.trim()) continue
    const name = s.name.replace(/\.(pdf|pptx|docx|txt|md|markdown|html?|tex|csv)\b/gi, '').replace(/[_]+/g, ' ').replace(/^(?:Simple )?Wikipedia: /, '')
    const parsed = parseSections(text, name)
    title ||= parsed.length > 1 && parsed[0].level === 1 && parsed[0].title !== name ? parsed[0].title : name
    sections.push(...parsed)
    all += `${text.slice(0, 6000)}\n`
  }
  return { title: title || 'Your material', language: detectLanguage(all), sections }
}

const MAX_TOPICS = 12
const MIN_WORDS = 30

function describe(sections: Section[]): string {
  for (const s of sections)
    for (const b of s.blocks) {
      if (b.kind === 'list') return gist(b.items.slice(0, 3).join(', '), 110)
      if (b.kind === 'para') {
        const first = sentences(b.text)[0]
        if (first && first.length > 20) return first.length <= 130 ? first : `${gist(first, 120)}.`
      }
    }
  return ''
}

/** Turns the sections into the topics of a course: small sections join their neighbours, big ones are split. */
export function planTopics(doc: Doc): TopicPlan[] {
  const usable = doc.sections.flatMap((s) => splitLong(s, doc.language)).filter((s) => s.blocks.length)
  if (!usable.length) return []
  let groups: Section[][] = []
  for (const s of usable) {
    const last = groups[groups.length - 1]
    const lastSize = last?.reduce((n, x) => n + size(x), 0) ?? 0
    const child = last && s.level > last[0].level
    if (last && (lastSize < MIN_WORDS || size(s) < MIN_WORDS || (child && lastSize + size(s) < 160))) last.push(s)
    else groups.push([s])
  }
  while (groups.length > MAX_TOPICS) {
    // Join the smallest neighbours until the course has a sensible number of topics.
    let at = 0
    let least = Infinity
    for (let i = 0; i + 1 < groups.length; i++) {
      const n = [...groups[i], ...groups[i + 1]].reduce((k, x) => k + size(x), 0)
      if (n < least) {
        least = n
        at = i
      }
    }
    groups = [...groups.slice(0, at), [...groups[at], ...groups[at + 1]], ...groups.slice(at + 2)]
  }
  const names = new Map<string, number>()
  return groups.map((g) => {
    const named = g.find((s) => size(s) >= 20) ?? g[0]
    let title = capital(named.title.replace(/^\d+(\.\d+)*[.)]?\s+/, '')) || doc.title
    const n = (names.get(title) ?? 0) + 1
    names.set(title, n)
    if (n > 1) title = `${title} (${n})`
    return { title, description: describe(g), sections: g }
  })
}

/** The parts of the material that talk about something the learner names, best first. */
export function findSections(doc: Doc, query: string): Section[] {
  const wanted = [...new Set(keyStems(query, doc.language))]
  if (!wanted.length) return []
  const scored = doc.sections
    .map((s) => {
      const counts = new Map<string, number>()
      for (const k of keyStems(sectionText(s), doc.language)) counts.set(k, (counts.get(k) ?? 0) + 1)
      const inTitle = new Set(keyStems(s.title, doc.language))
      let hit = 0
      let score = 0
      for (const w of wanted) {
        const c = counts.get(w) ?? 0
        if (c || inTitle.has(w)) hit++
        score += Math.min(4, c) + (inTitle.has(w) ? 5 : 0)
      }
      return { s, score: hit / wanted.length >= 0.6 ? score : 0 }
    })
    .filter((x) => x.score >= 4 && x.s.blocks.length)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.s)
  return doc.sections.filter((s) => scored.includes(s))
}
