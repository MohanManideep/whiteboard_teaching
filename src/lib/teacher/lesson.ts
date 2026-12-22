import type { Lesson, Page, Quiz } from '../schema'
import { board, draw, formula, point, title, write, type Check, type Line } from './beats'
import { blockText, sectionText, type Section } from './doc'
import { causeEffect, flow, mindMap, timeline, tree } from './sketch'
import { capital, clean, dropArticle, gist, keyPhrases, keyStems, seeded, sentences, shuffled, stem, telegraph, wordCount, words, type Phrase } from './text'

/**
 * The built-in teacher: turns text into a lesson at the board by rules, without any AI.
 * It finds the definitions, steps, parts, causes, dates and formulas in the text, picks the ones that matter most,
 * says them in short sentences and writes or draws the matching thing on the board.
 */

type Kind = 'define' | 'parts' | 'steps' | 'dates' | 'cause' | 'example' | 'contrast' | 'number' | 'formula' | 'fact'

export interface Point {
  kind: Kind
  /** What the teacher says: one or two short sentences. */
  say: string
  order: number
  /** Which of the lesson's sections it comes from. */
  section?: number
  score: number
  term?: string
  gloss?: string
  items?: string[]
  /** The full sentence for each item, when the text has one. */
  told?: string[]
  cause?: string
  effect?: string
  events?: { when: string; what: string; say: string }[]
  tex?: string
}

const MAX_SAY = 27
const TERM = `(?:(?:the|an?)\\s+)?([\\p{L}\\p{N}][\\p{L}\\p{M}\\p{N}'’ -]{1,42}?)`
const DEFINE = new RegExp(`^${TERM}(?:,[^,]{2,80},)?\\s+(?:is|are|was|were|means|refers? to|is defined as|are defined as|can be defined as|is called|is known as)\\s+((?:an?|the|any|one of|when|how|what|where)\\s.{12,})$`, 'iu')
const PRONOUN = /^(it|they|this|these|those|that|he|she|its|their|his|her|such|both|here|there|another|other|others|one|some|(?:in|during|at|for|by|from|to|on|with|because of) (?:this|these|that|those|it|its|their|them|such))\b/i
const NOT_A_TERM = /^(it|this|that|these|those|they|there|he|she|we|you|one|here|what|which|who|another|example|reason|result|first|second|last|next|most|many|some|all|each|goal|aim|purpose|idea|problem|question|answer|following|main|other|both|such|around|above|below|under|in|on|at|with|without|for|from|by|to|of|when|if|although|while|because|as|since|after|before|during|unlike|like|inside|within|between|among|today|now)\b/i
const PARTS =
  /^(.{3,60}?)\s+(?:consists? of|(?:is|are) made (?:up )?of|(?:is|are) composed of|comprises?|(?:is|are) divided into|(?:is|are) split into|contains?|includes?|has (?:two|three|four|five) (?:main )?(?:parts|types|stages|components|branches)[:,]?|come in)\s+(.+)$/i
const CAUSE: [RegExp, boolean][] = [
  [/^(.{8,110}?),?\s+(?:causes?|caused|leads? to|led to|results? in|resulted in|produces?|triggers?|triggered|brings? about|gives? rise to)\s+(.{6,})$/i, false],
  [/^(.{10,}?),?\s+(?:because of|because|due to|as a result of|owing to)\s+(.{6,})$/i, true],
  [/^(?:Because|Since|When|If)\s+(.{8,90}?),\s+(?:then\s+)?(.{10,})$/, false],
]

/** Openings that point back to the sentence before. */
const LINK = /^(?:however|but|instead|therefore|thus|hence|so|then|also|moreover|similarly|in contrast|on the other hand|as a result|consequently|furthermore|additionally|in addition|nevertheless|nonetheless|yet|and|meanwhile|likewise)\b,?\s+/i
const BACKWARD = /\b(?:this|these|those|such|the (?:former|latter|same|other)|he|she|they|his|her|their)\b/i
/** True when a sentence cannot be understood without the one before it. */
const leansBack = (say: string) => PRONOUN.test(say) || /\bthen\b/i.test(say.split(' ').slice(0, 8).join(' ')) || BACKWARD.test(say.split(' ').slice(0, 6).join(' '))

/** Shortens a sentence to something a teacher could say in one breath; empty when that is not possible. */
export function speakableSentence(sentence: string): string {
  let s = clean(sentence).replace(/^[-–•*]\s*/, '')
  if (wordCount(s) > MAX_SAY) {
    const semi = s.indexOf('; ')
    if (semi > 40) s = `${s.slice(0, semi)}.`
  }
  if (wordCount(s) > MAX_SAY) {
    const cuts = [...s.matchAll(/,\s+(?=(?:which|and|but|while|whereas|where|with|including|such as|so|although|as)\b)|\s+[–—]\s+/g)].map((m) => m.index)
    const cut = cuts.filter((i) => wordCount(s.slice(0, i)) >= 8 && wordCount(s.slice(0, i)) <= MAX_SAY && !inList(s, i)).pop()
    if (cut === undefined) return ''
    s = `${s.slice(0, cut)}.`
  }
  s = capital(s.trim())
  return /[.!?。！？।…]["'”’)]?$/.test(s) ? s : `${s.replace(/[:;,]$/, '')}.`
}

/** True when the comma at this place stands between the items of a list. */
function inList(s: string, at: number): boolean {
  const after = s.slice(at)
  // "hot lava, volcanic ash, and gases": the comma before is close, and no verb follows.
  if (/^,\s+(?:and|or)\b/.test(after)) return /,[^,]{2,40}$/.test(s.slice(0, at)) || !/^,\s+(?:and|or)\s+(?:\S+\s+){0,4}?(?:is|are|was|were|has|have|had|can|could|may|will|would|\p{L}{3,}(?:ed|es))\b/iu.test(after)
  return /^,\s+[^\s,]+(?:\s[^\s,]+){0,3},?\s+(?:and|or)\s/.test(after)
}

/** Text that fits the board, cut only where a clause ends; null when it would stop in the middle of a thought. */
export function tidy(text: string, max: number): string | null {
  const s = text.trim().replace(/[.!?;:,]+$/, '')
  if (s.length <= max) return s
  const ends = [...s.matchAll(/[,;:]\s|\s[–—-]\s|\s(?=(?:because|while|whereas|when|although|so that|in order to)\s)/g)].map((m) => m.index).filter((i) => i <= max && !inList(s, i))
  // "Where the ridge is above the sea, ..." is only the first half of a thought.
  if (/^(?:where|when|if|because|since|as|although|while|to|after|before|developed)\s/i.test(s)) return null
  for (const i of ends) {
    const cut = s.slice(0, i).replace(/[\s,;:–-]+$/, '')
    if (wordCount(cut) < 3 && /,/.test(s[i])) return null
    if (wordCount(cut) >= 4 && gist(cut, 999) === cut && !BROKEN.test(cut)) return cut
  }
  return null
}
/** "Volcanoes are not found" says something wrong when the rest of the sentence is missing, and "are found" says nothing. */
const BROKEN = /\b(?:not|never|no|nor|cannot|rarely|hardly|few|only)\b|n't\b|\b(?:is|are|was|were|be|been) (?:\p{L}+ed|found|made|known|seen|built)$/iu

/** "a mountain that ...", "rocks that ..."; but not "found on other planets". */
const NOUNLIKE = /^(?:an?|the|any|one of|when|how|what|where)\s|^(?:\p{L}+\s){0,3}\p{L}{3,}s\s+(?:that|which|of|with|who|where|in|made|formed|built)\b/iu

/** What a topic is, in one sentence, even when the text says it in a very long one. */
function definition(raw: string, topicStems: Set<string>, language: string): Omit<Point, 'order' | 'score'> | null {
  if (!topicStems.size) return null
  const s = clean(raw).replace(/^((?:(?:the|an?)\s+)?[^,.;]{2,40}?)\s+or\s+[^,.;]{2,40}?\s+(?=(?:is|are|was|were)\s)/i, '$1 ')
  const m = new RegExp(`^${TERM}(?:,[^,]{2,80},)?\\s+(is|are|was|were|means|refers? to)\\s+(.{12,})$`, 'iu').exec(s.replace(/[.!?]$/, ''))
  if (!m || NOT_A_TERM.test(m[1]) || leansBack(s) || BROKEN.test(m[3].slice(0, 30)) || (!/^(?:means|refers?)/i.test(m[2]) && !NOUNLIKE.test(m[3]))) return null
  const stems = keyStems(m[1], language)
  if (!stems.length || stems.length > topicStems.size + 1 || ![...topicStems].every((t) => stems.includes(t))) return null
  let gloss = m[3]
  const head = wordCount(s) - wordCount(gloss)
  if (head + wordCount(gloss) > MAX_SAY) {
    const cuts = [...gloss.matchAll(/[,;]\s|\s[–—]\s|\s(?=(?:which|that|where|who|when|while|because|in which)\s)/g)].map((x) => x.index).filter((i) => !inList(gloss, i) && wordCount(gloss.slice(0, i)) >= 4 && head + wordCount(gloss.slice(0, i)) <= MAX_SAY)
    const cut = cuts.pop()
    if (cut === undefined) return null
    gloss = gloss.slice(0, cut)
  }
  gloss = gloss.replace(/,\s+(?:often|usually|typically|especially|mostly|generally)\s[^,]*$/i, '')
  const start = s.slice(0, s.indexOf(m[3]))
  return { kind: 'define', say: capital(`${start}${gloss}`.trim()) + '.', term: m[1].trim(), gloss }
}

/** Splits "a, b and c" into its items; empty when it is not a short, clean list. */
function enumeration(text: string): string[] {
  const body = text.replace(/[.!?]$/, '').replace(/^(?:the |both |mainly |mostly )?(?:following|two|three|four|five|several)[^:]*:\s*/i, '')
  const items = body
    .split(/,\s*(?:and|or|as well as)\s+|,\s+|\s+(?:and|as well as)\s+/i)
    .map((x) => dropArticle(x.trim()))
    .filter(Boolean)
  return items.length >= 2 && items.length <= 6 && items.every((x) => wordCount(x) <= 5 && x.length <= 34 && !/\b(?:left|right|upper|lower|inner|outer|first|second)$/i.test(x)) ? items : []
}

/** Drops an opening like "In summer," or "When the light is strong,". */
const INTRO = /^(?:According to|Sometimes|Commonly|In|By|During|Since|After|Before|Around|When|If|As|While|Although|Unlike|Despite|Because|At|On|For)\b[^,]{0,60},\s+/
const short = (s: string, max: number): string => capital(tidy(telegraph(dropArticle(s.replace(INTRO, ''))), max) ?? '')

const YEAR = /\b(1[0-9]\d{2}|20\d{2})\b/

function classify(raw: string, order: number, english: boolean): Point | null {
  const say = speakableSentence(raw)
  const n = wordCount(say)
  if (!say || n < 5 || /\?$/.test(say) || /:\.?$/.test(raw.trim()) || !/^["“'‘]?[\p{L}\p{N}$]/u.test(say)) return null
  if ((say.match(/[=<>{}\\|]/g) ?? []).length > 3 && !say.includes('$')) return null
  const p: Point = { kind: 'fact', say, order, score: 0 }
  if (!english) return p
  const body = say.replace(/[.!?]$/, '')
  const math = say.match(/\$([^$]*(?:=|\\(?:to|approx|propto|le|ge))[^$]*)\$/)
  if (math) return { ...p, kind: 'formula', tex: math[1] }
  const d = DEFINE.exec(body)
  if (d && !NOT_A_TERM.test(d[1]) && !/\b(?:examples?|causes?|reasons?|results?|effects?|parts?|date|name|word)\b/i.test(d[1]) && wordCount(d[1]) <= 5 && !/\b(of|in|that|for)\b/i.test(d[1].slice(-4))) {
    return { ...p, kind: 'define', term: d[1].trim(), gloss: d[2].trim() }
  }
  const parts = PARTS.exec(body)
  if (parts && !PRONOUN.test(parts[1])) {
    const items = enumeration(parts[2])
    if (items.length >= 2) return { ...p, kind: 'parts', term: dropArticle(parts[1]), items }
  }
  if (/\b(for example|for instance|such as|e\.g\.)/i.test(say)) return { ...p, kind: 'example' }
  for (const [re, swapped] of CAUSE) {
    const m = re.exec(body)
    if (!m || PRONOUN.test(m[1])) continue
    const [cause, effect] = swapped ? [m[2], m[1]] : [m[1], m[2]]
    const [from, to] = [short(cause, 46), short(effect, 46)]
    return from && to ? { ...p, kind: 'cause', cause: from, effect: to } : p
  }
  if (/\b(whereas|unlike|in contrast|on the other hand|rather than|compared (?:to|with)|differs?)\b/i.test(say)) return { ...p, kind: 'contrast' }
  if (/\b\d[\d,.]*\s?(?:%|percent|per cent|million|billion|trillion|km|kilomet|met(?:er|re)|kg|°|degrees|times|years)/i.test(say)) return { ...p, kind: 'number' }
  return p
}

const WEIGHT: Record<Kind, number> = { define: 3, steps: 3.4, parts: 2.6, dates: 3, formula: 2.8, cause: 1.9, example: 1.1, contrast: 1.4, number: 0.9, fact: 0.4 }

const STEP_ONE = /^(?:first(?:ly)?(?: of all)?|to (?:start|begin) with|in the (?:first (?:step|stage)|beginning)),?\s+/i
const STEP_ON = /^(?:second(?:ly)?|third(?:ly)?|fourth(?:ly)?|then|next|after (?:that|this)|afterwards|later|finally|lastly|in the end),?\s+/i

/** Steps told as sentences: "First, ... Then ... Finally, ...". */
function toldSteps(list: string[]): { from: number; to: number; items: string[]; told: string[] } | null {
  const from = list.findIndex((s) => STEP_ONE.test(s))
  if (from < 0) return null
  let to = from + 1
  while (to < list.length && STEP_ON.test(list[to])) to++
  if (to - from < 3) return null
  const told = list.slice(from, Math.min(to, from + 5)).map(speakableSentence)
  const items = list.slice(from, Math.min(to, from + 5)).map((s) => capital(short(clean(s).replace(STEP_ONE, '').replace(STEP_ON, ''), 56)))
  return items.every((x) => x.length > 3) && told.every(Boolean) ? { from, to, items, told } : null
}

/** Everything worth teaching in a text, in the order it comes, each with a score for how much it matters. */
export function findPoints(sections: Section[], terms: Phrase[], language: string, topic: string): Point[] {
  const english = language === 'en'
  const weight = new Map<string, number>()
  for (const t of terms.slice(0, 25)) for (const s of t.stems) weight.set(s, Math.max(weight.get(s) ?? 0, Math.sqrt(t.score)))
  const points: Point[] = []
  const topicStems = new Set(keyStems(dropArticle(topic.replace(/\s\(\d+\)$/, '').split(':').pop() ?? topic), language))
  let order = 0
  for (const [si, section] of sections.entries()) {
    const add = (p: Point | null) => {
      if (p) points.push({ ...p, section: si })
    }
    for (const [bi, b] of section.blocks.entries()) {
      if (b.kind === 'formula') {
        add({ kind: 'formula', say: '', tex: b.tex, order: order++, score: 0 })
      } else if (b.kind === 'list') {
        const items = b.items.map((x) => gist(telegraph(x.split(/\s[–—:-]\s|:\s/)[0]), 34)).filter((x) => x.length > 1)
        const short = items.length >= 2 && b.items.every((x) => wordCount(x) <= 28)
        if (b.ordered && short && items.length >= 3) add({ kind: 'steps', say: lead(b.lead), items: items.slice(0, 5), order: order++, score: 0, term: section.title })
        else if (short && items.length <= 6 && b.items.every((x) => wordCount(x) <= 6)) add({ kind: 'parts', say: lead(b.lead), items: items.slice(0, 5), order: order++, score: 0, term: section.title })
        else for (const x of b.items) for (const s of sentences(x)) add(classify(s, order++, english))
      } else {
        const list = sentences(b.text)
        const dated = english ? list.filter((s) => YEAR.test(s) && wordCount(s) <= 40) : []
        const years = new Set(dated.map((s) => YEAR.exec(s)?.[1]))
        if (years.size >= 3) {
          const events = [...years].slice(0, 5).map((y) => {
            const s = dated.find((x) => YEAR.exec(x)?.[1] === y) ?? ''
            const plain = clean(s)
              .replace(new RegExp(`(?:^|\\s)(?:In|By|On|Around|Since|From|During)?\\s*(?:\\d{1,2}\\s+)?(?:\\p{Lu}\\p{Ll}+\\s+)?(?:\\d{1,2},\\s*)?${y},?`, 'iu'), ' ')
              .trim()
            const found = /\b(?:discovered|showed|found|proved|demonstrated|announced|realized|suggested) that (.{12,})/i.exec(plain)
            return { when: y ?? '', what: short(found ? found[1] : plain, 60), say: speakableSentence(s) }
          })
          events.sort((x, y) => Number(x.when) - Number(y.when))
          if (events.every((e) => e.what.length > 6 && e.say)) add({ kind: 'dates', say: '', events, order: order++, score: 0, term: section.title })
        }
        const steps = english ? toldSteps(list) : null
        if (steps) add({ kind: 'steps', say: '', items: steps.items, told: steps.told, order: order++, score: 0, term: section.title })
        list.forEach((s, i) => {
          if (steps && i >= steps.from && i < steps.to) return
          const what = english ? definition(s, topicStems, language) : null
          const p = what ? { ...what, order: order++, score: 1 } : classify(s, order++, english)
          if (p && i === 0 && bi === 0) p.score += 0.8
          add(p)
        })
      }
    }
    order += 10
  }
  const seen: Set<string>[] = []
  return points.filter((p) => {
    const stems = keyStems([p.say, ...(p.items ?? []), ...(p.events ?? []).map((e) => e.what)].join(' '), language)
    const unique = new Set(stems)
    // Saying the same thing twice teaches nothing new.
    if (p.say && seen.some((o) => [...unique].filter((s) => o.has(s)).length > 0.75 * Math.min(unique.size, o.size) && unique.size > 3)) return false
    if (p.say) seen.push(unique)
    const about = [...unique].reduce((n, s) => n + (weight.get(s) ?? 0), 0) / Math.sqrt(Math.max(4, unique.size))
    p.score += WEIGHT[p.kind] + about
    if (p.kind === 'define' && keyStems(p.term ?? '', language).some((s) => topicStems.has(s))) p.score += 2.5
    if (p.kind === 'fact' && !unique.size) p.score = 0
    if (leansBack(p.say)) p.score -= 1.2
    const n = wordCount(p.say)
    if (n > 24) p.score -= 0.4
    return true
  })
}

/** The sentence before a list, when it says something by itself. */
function lead(s: string): string {
  const t = speakableSentence(s.replace(/:\s*$/, '.'))
  return wordCount(t) >= 4 && !/\b(?:are|is|include|includes|of|following)\.$/i.test(t) ? t : ''
}

const NOTE = 100
/** A short note for the board that carries the sentence's point; null when only a broken piece would fit. */
function shortNote(say: string): string | null {
  const s = say.replace(LINK, '').replace(/^There (?:is|are|was|were) /, '').replace(/[.!]$/, '')
  const whole = telegraph(dropArticle(s))
  // "When the pressure is high, ..." belongs to the point, "In summer, ..." can go.
  const text = whole.length <= NOTE && /^(?:when|if|because|since|after|before)\b/i.test(s) ? whole : tidy(telegraph(dropArticle(s.replace(INTRO, ''))), NOTE)
  return text && `- ${capital(text)}`
}
export const note = (say: string): string => shortNote(say) ?? `- ${capital(gist(telegraph(dropArticle(say.replace(INTRO, ''))), 120))}`
const glossNote = (p: Point) => `${capital(p.term ?? '')}: ${tidy(telegraph(p.gloss ?? ''), NOTE + 10 - (p.term ?? '').length) ?? gist(telegraph(p.gloss ?? ''), NOTE + 10 - (p.term ?? '').length)}`

const OPENERS: Partial<Record<Kind, string[]>> = {
  example: ["Here's an example.", 'Let me make that concrete.'],
  cause: ["And here's the why.", 'Watch what leads to what.'],
  contrast: ['Careful, there is a difference here.', "Don't mix these up."],
  number: ["Here's a number to remember."],
  fact: ['', '', "Now here's the next piece.", '', 'Notice this.'],
  define: ['', "Here's a term you need.", "Let's be clear about this word."],
}

const SPECIAL = new Set<Kind>(['steps', 'parts', 'dates'])
/** What a board is about, from the kind of its first point. */
const HEADING: Partial<Record<Kind, string>> = {
  steps: 'Step by step',
  cause: 'Why it happens',
  parts: 'What belongs to it',
  dates: 'When it happened',
  example: 'Examples',
  contrast: 'What is different',
  number: 'Facts and numbers',
  formula: 'As a formula',
}

interface Script {
  lines: Line[]
  figure: boolean
  notes: number
  used: Point[]
  title: string
}

/** Writes boards from points: at most five notes and one drawing on each. */
class Writer {
  pages: Script[] = []
  private counts: Partial<Record<Kind, number>> = {}
  private n = 0
  private english: boolean
  private common: Set<string>
  constructor(english: boolean, text: string) {
    this.english = english
    this.common = new Set(words(text))
  }

  /** A term inside a sentence: lower case, unless the text always writes it with a capital (a name). */
  low(term: string): string {
    const t = dropArticle(term)
    // "World War II" and "United States" are names, even where "world" and "united" are ordinary words.
    if (/\s\p{Lu}/u.test(t)) return t
    const first = t.split(' ')[0]
    const small = first.toLowerCase()
    return this.common.has(small) || this.common.has(`${small}s`) ? small + t.slice(first.length) : t
  }

  open(name: string, say: string) {
    this.pages.push({ lines: [[say, title(gist(name, 44))]], figure: false, notes: 0, used: [], title: name })
  }

  get page() {
    return this.pages[this.pages.length - 1]
  }

  private id = () => `n${++this.n}`

  private say(p: Point) {
    const list = this.english ? OPENERS[p.kind] : undefined
    if (!list) return p.say
    const c = (this.counts[p.kind] = (this.counts[p.kind] ?? 0) + 1)
    // Every kind of sentence gets its opening words only now and then, or it sounds like a machine.
    const opener = p.kind === 'fact' ? list[c % list.length] : c <= list.length ? list[c - 1] : ''
    const plain = capital(p.say.replace(/^(?:for example|for instance),\s+/i, '').replace(LINK, ''))
    return opener && wordCount(p.say) <= 24 ? `${opener} ${plain}` : p.say
  }

  private causeNote(p: Point): string | null {
    const both = `- ${p.cause} → ${p.effect}`
    return p.kind === 'cause' && p.effect && both.length <= NOTE ? both : shortNote(p.say)
  }

  add(p: Point, next?: Point) {
    const { page } = this
    const en = this.english
    const fig = `d${this.pages.length}`
    page.used.push(p)
    switch (p.kind) {
      case 'define': {
        const id = this.id()
        page.lines.push([this.say(p), write(id, glossNote(p), 'blue')])
        if (en) page.lines.push([this.pages.length === 1 && page.used.length === 1 ? 'Keep this sentence in mind, everything else builds on it.' : `So that is what we mean by ${this.low(p.term ?? '')}.`, point(id, 'underline')])
        page.notes++
        return
      }
      case 'parts': {
        const items = p.items ?? []
        const parts = tree(gist(p.term ?? '', 26), items)
        page.lines.push([en ? `${p.say || `Let's break this down: ${this.low(p.term ?? '')}.`} Let me draw that.` : p.say, draw(fig, parts[0])])
        items.slice(0, 5).forEach((x, i) => page.lines.push([en ? `${i === 0 ? 'First,' : i === items.length - 1 ? 'And' : 'Then'} ${this.low(x)}.` : `${x}.`, draw(fig, parts[i + 1])]))
        page.figure = true
        return
      }
      case 'steps': {
        const items = p.items ?? []
        const order = ['First', 'Then', 'After that', 'Next', 'And finally']
        flow(items).forEach((s, i, all) =>
          page.lines.push([p.told ? p.told[i] : en ? `${i === 0 ? `${p.say || 'It goes step by step.'} First` : i === all.length - 1 ? 'And finally' : order[i]}: ${items[i]}.` : `${items[i]}.`, draw(fig, s)]),
        )
        if (en) page.lines.push(['The order matters here, so follow the arrows down.', point(`${fig}.s1`, 'circle')])
        page.figure = true
        return
      }
      case 'dates': {
        const events = p.events ?? []
        timeline(events).forEach((s, i) => page.lines.push([`${i === 0 ? "Let's put this on a timeline. " : ''}${events[i].say}`, draw(fig, s)]))
        page.figure = true
        return
      }
      case 'formula': {
        const id = this.id()
        page.lines.push([p.say || 'Written as a formula, it looks like this.', formula(id, p.tex ?? '')])
        if (en) page.lines.push(['Take a moment to look at each symbol.', point(id, 'circle')])
        page.notes++
        return
      }
      case 'cause': {
        // One drawing fits on a board: leave the space when the next point needs it more.
        if (!page.figure && p.cause && p.effect && !(next && SPECIAL.has(next.kind))) {
          page.lines.push([this.say(p), draw(fig, causeEffect(p.cause, p.effect))])
          page.lines.push(['Follow the arrow: this one leads to that one.', point(`${fig}.leads`, 'circle')])
          page.figure = true
          return
        }
        break
      }
    }
    const text = this.causeNote(p)
    if (!text) {
      // Better only said than written down in pieces.
      page.lines.push([this.say(p)])
      return
    }
    const id = this.id()
    page.lines.push([this.say(p), write(id, text, p.kind === 'contrast' ? 'red' : p.kind === 'number' || p.kind === 'example' ? 'green' : 'black')])
    page.notes++
  }

  full(p: Point) {
    const special = SPECIAL.has(p.kind)
    return this.page.notes >= 5 || this.page.lines.length >= 10 || (special && (this.page.figure || this.page.notes >= 4))
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const BLANK = '_____'

/** Leaves out words that are no things, such as "active": a wrong answer must at least fit into the question. */
const nouns = (terms: Phrase[], text: string): Phrase[] =>
  terms.filter((t, i) => i < 100 && (/^\p{Lu}/u.test(t.text) || new RegExp(`\\b(?:the|an?|of|called)\\s+${escapeRe(t.text)}(?=[.,;:]|\\s(?:is|are|was|were|of|that|which|in|to|and|or|from|can|has|have|on|at|by|with)\\b)`, 'iu').test(text)))

/** Terms that could stand in for the right answer: alike in shape, but not in the sentence itself. */
function decoys(term: string, sentence: string, terms: Phrase[], random: () => number, count = 3): string[] {
  const own = new Set(keyStems(term))
  const near = new Set(keyStems(sentence))
  const plural = /s$/i.test(term)
  const name = /^\p{Lu}/u.test(term)
  const fits = terms.filter((t) => t.text.toLowerCase() !== term.toLowerCase() && t.text.length > 2 && !/^\p{L}+(?:est|eeper|ier)$/u.test(t.text) && !t.stems.some((s) => own.has(s) || near.has(s)))
  const rank = (t: Phrase) =>
    (wordCount(t.text) === wordCount(term) ? 0 : 2) + (/s$/i.test(t.text) === plural ? 0 : 1) + (/^\p{Lu}/u.test(t.text) === name ? 0 : 2) + (t.count > 1 ? 0 : 1.5) - Math.min(1.5, t.count / 4)
  const best = fits.sort((a, b) => rank(a) - rank(b)).slice(0, count + 4)
  const out: string[] = []
  for (const t of shuffled(best, random)) {
    if (out.length < count && !out.some((o) => stem(o) === stem(t.text))) out.push(t.text)
  }
  return out
}

/** A fill-the-gap question with options, made from one sentence. Null when the sentence does not suit one. */
export function gapQuestion(p: Point, terms: Phrase[], random: () => number): Check | null {
  if (!p.say || wordCount(p.say) < 6 || leansBack(p.say) || p.say.includes('$')) return null
  const make = (right: string, wrong: string[], sentence: string): Check | null => {
    if (wrong.length < 2) return null
    const options = shuffled([right, ...wrong], random)
    return { ask: sentence, options, answer: options.indexOf(right), why: p.say }
  }
  if (p.kind === 'define' && p.term && p.gloss) {
    const right = capital(dropArticle(p.term))
    const g = gist(p.gloss, 110)
    if (!keyStems(p.term).some((s) => keyStems(g).includes(s))) {
      const wrong = decoys(p.term, p.say, terms, random).map(capital)
      const q = make(right, wrong, `Which term means: ${g}?`)
      if (q) return q
    }
  }
  const year = YEAR.exec(p.say)
  if (year && !/\d/.test(p.say.replace(year[0], ''))) {
    const y = Number(year[1])
    const steps = shuffled([-12, -7, 5, 9, 14, -21], random).slice(0, 3)
    return make(year[1], steps.map((d) => String(y + d > new Date().getFullYear() ? y - d : y + d)).filter((x, i, all) => all.indexOf(x) === i), `${BLANK_IN(p.say, year[1])}`)
  }
  const amount = p.kind === 'number' ? /(?<![\p{L}\d.,])(\d[\d,]*(?:\.\d+)?)(?=\s?(?:%|\p{L}))/u.exec(p.say) : null
  if (amount && (p.say.match(/\d[\d,.]*/g) ?? []).length === 1) {
    const v = Number(amount[1].replace(/,/g, ''))
    if (v >= 10) {
      const nice = (x: number) => (Number.isInteger(v) ? Math.round(x).toLocaleString('en-US', { useGrouping: amount[1].includes(',') }) : x.toFixed(amount[1].split('.')[1].length))
      const percent = /^\s?%|^\s?per/i.test(p.say.slice(amount.index + amount[1].length))
      return make(amount[1], (percent ? [v / 2, v / 4, (100 + v) / 2] : [v / 2, v * 2, v * 5]).map(nice).filter((x) => x !== amount[1]), BLANK_IN(p.say, amount[1]))
    }
  }
  const inside = terms
    .slice(0, 30)
    .map((t) => ({ t, m: new RegExp(`(?<![\\p{L}\\p{N}-])${escapeRe(t.text)}(?![\\p{L}\\p{N}'’-])`, 'iu').exec(p.say) }))
    .filter((x) => x.m && x.m[0].length > 3 && fairGap(p.say, x.m[0], x.m.index))
  // Ask for the last key term of the sentence: the start already says what it is about.
  const pick = inside.sort((a, b) => (b.m?.index ?? 0) - (a.m?.index ?? 0))[0]
  if (!pick?.m) return null
  const right = pick.m[0]
  const named = isName(right)
  return make(right, decoys(right, p.say, terms, random).filter((w) => isName(w) === named), BLANK_IN(p.say, right))
}

const isName = (w: string) => w.split(' ').every((x) => /^(?:\p{Lu}|\d|of$|the$)/u.test(x))
/**
 * A gap is fair when only one word can fill it: a name, or a word that the sentence introduces ("is called ...").
 * "The mountain throws out _____" would be right with lava as well as with magma.
 */
function fairGap(say: string, right: string, at: number): boolean {
  const before = say.slice(0, at).trimEnd()
  const after = say.slice(at + right.length).trimStart()
  const rest = new Set(keyStems(`${before} ${after}`))
  if (keyStems(right).some((s) => rest.has(s))) return false
  // One item of a list could be swapped for many others.
  if (/(?:,|\band|\bor|\binclud\p{L}+)$/iu.test(before) || inList(after, 0)) return false
  if (isName(right) && at > 0) return !/\p{Lu}[\p{L}.]*$/u.test(before) && !/^(?:\p{Lu}|['’-]|\d)/u.test(after)
  return /\b(?:called|known as|named|termed|referred to as)(?:\s+(?:the|an?))?$/i.test(before)
}
const BLANK_IN = (s: string, w: string) => `Fill the gap: ${capital(s.replace(/^(?:Therefore|However|Thus|Hence|Also|Then|So),?\s+/i, '')).replace(w, BLANK)}`

function buildQuiz(points: Point[], terms: Phrase[], avoid: Set<string>, seed: string): Quiz {
  const random = seeded(`${seed}|quiz`)
  const ranked = points.filter((p) => p.say).sort((a, b) => b.score - a.score)
  const questions: Quiz['questions'] = []
  const answers = new Set<string>()
  const steps = points.find((p) => p.kind === 'steps' && (p.items?.length ?? 0) >= 3)
  if (steps?.items) {
    const i = Math.min(1, steps.items.length - 2)
    const options = shuffled(steps.items.filter((_, j) => j !== i).slice(0, 4), random)
    questions.push({ question: `What comes right after "${steps.items[i]}"?`, options, answer: options.indexOf(steps.items[i + 1]), explanation: `The order is: ${steps.items.join(', then ')}.` })
  }
  const causes = points.filter((p, i) => p.kind === 'cause' && p.cause && p.effect && !leansBack(p.say) && !leansBack(p.effect) && points.findIndex((q) => q.effect === p.effect) === i)
  if (causes.length >= 3) {
    const right = causes[0].effect!
    const options = shuffled(causes.slice(0, 4).map((c) => c.effect!), random)
    questions.push({ question: `What does this lead to: ${causes[0].cause}?`, options, answer: options.indexOf(right), explanation: causes[0].say })
  }
  // New questions first; the ones from the boards come back when there are too few.
  for (const again of [false, true])
  for (const p of ranked) {
    if (questions.length >= (again ? 3 : 5)) break
    const q = gapQuestion(p, terms, random)
    if (!q || (!again && avoid.has(q.ask)) || answers.has(q.options[q.answer].toLowerCase())) continue
    answers.add(q.options[q.answer].toLowerCase())
    questions.push({ question: q.ask, options: q.options, answer: q.answer, explanation: p.say })
  }
  for (const p of points.filter((x) => x.kind === 'parts' && x.items && x.term)) {
    if (questions.length >= 3) break
    const items = p.items!
    const own = new Set(items.flatMap((x) => keyStems(x)))
    const wrong = shuffled(terms.filter((t) => t.count > 1 && !t.stems.some((x) => own.has(x)) && !keyStems(p.term!).some((x) => t.stems.includes(x))), random).slice(0, 3)
    if (wrong.length < 2) continue
    const right = capital(items[Math.floor(random() * items.length)])
    const options = shuffled([right, ...wrong.map((t) => capital(t.text))], random)
    questions.push({ question: `Which one did we list under: ${p.term}?`, options, answer: options.indexOf(right), explanation: `The list was: ${items.join(', ')}.` })
  }
  const summary = ranked.filter((p) => !leansBack(p.say)).slice(0, 5).sort((a, b) => a.order - b.order).map((p) => capital(p.say.replace(LINK, '')))
  return { questions, summary }
}

/** Makes a whole lesson from sections of text. Null when there is too little to teach from. */
export function buildLesson(topic: string, sections: Section[], language: string, context: Section[] = sections): Lesson | null {
  const text = sections.map(sectionText).join('\n')
  const english = language === 'en'
  const terms = keyPhrases(text, language, topic)
  const whole = context === sections ? text : context.map(sectionText).join('\n')
  const wider = nouns(context === sections ? terms : [...terms, ...keyPhrases(whole, language).slice(0, 60)], whole)
  const points = findPoints(sections, terms, language, topic)
  if (!points.length) return null
  const own = keyStems(dropArticle(topic.replace(/\s\(\d+\)$/, '').split(':').pop() ?? topic), language)
  if (english && context !== sections && !points.some((p) => p.kind === 'define' && own.every((s) => keyStems(p.term ?? '', language).includes(s)))) {
    // This part does not say what its topic is, but another part of the material may.
    for (const s of context.flatMap((c) => c.blocks).flatMap((b) => (b.kind === 'para' ? sentences(b.text) : []))) {
      const what = definition(s, new Set(own), language)
      if (!what) continue
      points.unshift({ ...what, order: -1, section: 0, score: 6 })
      break
    }
  }
  const name = topic.replace(/\s\(\d+\)$/, '')
  const plain = dropArticle(name.split(':').pop()?.trim() || name)

  const max = Math.min(14, Math.max(5, Math.round(points.length * 0.6)))
  const topicStems = new Set(keyStems(plain, language))
  const main =
    points.filter((p) => p.kind === 'define' && keyStems(p.term ?? '', language).some((s) => topicStems.has(s))).sort((a, b) => a.order - b.order)[0] ??
    points.find((p) => p.kind === 'steps') ??
    points.find((p) => p.say && !PRONOUN.test(p.say) && p.score > 1) ??
    points[0]
  const chosen: Point[] = []
  const named = (p: Point) => keyStems(p.term ?? '', language).join(' ')
  const explained = new Set([named(main)])
  for (const p of points.filter((x) => x !== main && x.score > 0.6).sort((a, b) => b.score - a.score)) {
    if (chosen.length >= max) break
    // One definition for each word is enough.
    if (p.kind === 'define' && explained.has(named(p))) continue
    if (p.kind === 'define') explained.add(named(p))
    chosen.push(p)
  }
  chosen.sort((a, b) => a.order - b.order)
  if (english) {
    // "These volcanoes ..." makes no sense when the sentence before it was left out.
    for (let i = 0; i < chosen.length; i++) {
      const p = chosen[i]
      if (!p.say) continue
      const before = (i ? chosen[i - 1] : main).order === p.order - 1
      if (!before && leansBack(p.say.replace(LINK, ''))) chosen.splice(i--, 1)
      else if (!before && LINK.test(p.say)) chosen[i] = { ...p, say: capital(p.say.replace(LINK, '')) }
    }
  }

  const w = new Writer(english, text)
  // Board 1: the idea, and a map of the words that matter.
  w.open(name, english ? `Our topic today: ${w.low(plain)}. ${main.kind === 'define' ? "First of all, what do we mean by that?" : "Let's start with the big picture."}` : `${name}.`)
  if (main.say || main.kind === 'steps') w.add(main, chosen[0])
  const candidates = terms.filter((t) => t.text.length <= 30 && !t.stems.every((s) => topicStems.has(s)) && t.count >= (terms[0]?.count > 3 ? 2 : 1)).slice(0, 8)
  // A map of bare words teaches nothing: every word needs a sentence to go with it.
  const about = new Map<Phrase, Point>()
  if (chosen.length > 4)
    for (const t of candidates) {
      const p = chosen.find((x) => x.kind === 'fact' && !leansBack(x.say) && wordCount(x.say) <= 22 && ![...about.values()].includes(x) && t.stems.every((s) => keyStems(x.say, language).includes(s)))
      if (p) about.set(t, p)
    }
  const bare = candidates.filter((t) => !about.has(t)).slice(0, english ? 0 : 4)
  const mapTerms = [...[...about.keys()].slice(0, 4), ...bare].slice(0, 4)
  let fresh = true
  if (!w.page.figure && mapTerms.length >= 3 && main.kind !== 'steps' && main.kind !== 'parts') {
    const map = mindMap(gist(plain, 32), mapTerms.map((t) => t.text))
    w.page.lines.push([english ? 'Here is a map of the ideas around it.' : '', draw('map', map[0])])
    mapTerms.forEach((t, i) => {
      // What is said here is not repeated later.
      const p = about.get(t)
      if (p) {
        chosen.splice(chosen.indexOf(p), 1)
        w.page.used.push(p)
      }
      const said = p?.say ?? `${t.text}.`
      w.page.lines.push([said, draw('map', map[i + 1])])
    })
    if (english) w.page.lines.push(['Everything we do today connects back to this one in the middle.', point('map.center', 'circle')])
    w.page.figure = true
  } else fresh = false

  // Then the points themselves, a few per board.
  let where: Section | null = null
  const links = ['Good. Wiping the board, and on to the next part.', "Now let's go a little deeper.", 'Next part. This builds on what we just saw.', 'Almost there. One more piece.']
  const marked = new Set<string>()
  chosen.forEach((p, i) => {
    const s = sections[p.section ?? 0]
    const moved = s !== where && where !== null && w.page.notes + (w.page.figure ? 2 : 0) >= 3
    if (fresh || w.full(p) || moved) {
      const own = clean(s.title).replace(/^\d+(\.\d+)*\s+/, '')
      const options = [own !== name ? own : '', ...(english ? [p.kind === 'define' ? `What ${w.low(p.term ?? '')} means` : '', HEADING[p.kind] ?? '', `More about ${w.low(plain)}`, 'What else to know', 'A closer look'] : [])]
      const heading = options.find((o) => o && !w.pages.some((x) => x.title === o)) ?? `${plain}, part ${w.pages.length + 1}`
      w.open(heading, english ? links[(w.pages.length - 1) % links.length] : `${heading}.`)
      fresh = false
    }
    where = s
    w.add(p, chosen[i + 1])
    // Now and then go back to a note and mark it, the way a teacher does.
    const last = w.page.lines[w.page.lines.length - 1][1]
    if (english && last?.type === 'write' && i % 3 === 1) {
      const key = terms.slice(0, 8).find((t) => t.count >= 3 && !marked.has(t.text) && new RegExp(escapeRe(t.text), 'i').test(p.say))
      if (key) marked.add(key.text)
      w.page.lines.push([key ? `This is worth marking, because the word ${key.text} comes up again and again.` : 'Let me mark that one.', point(last.id, i % 2 ? 'highlight' : 'tick', i % 2 ? 'red' : 'green')])
    }
  })

  const random = seeded(topic)
  const asked = new Set<string>()
  const pages: Page[] = w.pages.map((s) => {
    let check: Check | undefined
    if (english && s.used.length >= 2)
      for (const p of [...s.used].sort((a, b) => b.score - a.score)) {
        const q = gapQuestion(p, wider, random)
        if (q && !asked.has(q.ask)) {
          asked.add(q.ask)
          check = q
          break
        }
      }
    return board(gist(s.title, 60), s.lines, check)
  })

  // Last board: say the main points again.
  const top = [main, ...chosen].filter((p) => p.say && (!english || !leansBack(p.say))).sort((a, b) => b.score - a.score).slice(0, 4).sort((a, b) => a.order - b.order)
  if (top.length >= 2 && pages.length > 1) {
    const lines: Line[] = [[english ? "Let's look back at what you learned." : name, title(english ? 'What to remember' : name)]]
    top.forEach((p, i) => {
      lines.push([capital(p.say.replace(LINK, '')), write(`r${i + 1}`, p.kind === 'define' ? `- ${glossNote(p)}` : note(p.say))])
    })
    if (english) lines.push(['If you can explain these in your own words, you have got it. Well done!', point('r1', 'tick', 'green')])
    pages.push(board(english ? 'What to remember' : name, lines))
  }
  const quiz = english ? buildQuiz(points, wider, asked, topic) : { questions: [], summary: top.map((p) => p.say) }
  return { title: name, language, pages, quiz }
}

/** A quiz about boards that came without one (lessons saved by earlier versions). */
export function quizFromPages(name: string, pages: Page[], language: string): Quiz {
  const section: Section = { title: name, level: 1, blocks: pages.map((p) => ({ kind: 'para', text: p.beats.map((b) => b.say).join(' ') })) }
  const terms = keyPhrases(blockText(section.blocks[0] ?? { kind: 'para', text: '' }) + '\n' + sectionText(section), language, name)
  return buildQuiz(findPoints([section], terms, language, name), terms, new Set(), name)
}

/** The board that follows a quick check: right or wrong, and why. */
export function feedbackBoard(page: Page, picked: number): { page: Page; verdict: 'correct' | 'incorrect' } {
  const right = page.options?.[page.answer ?? 0] ?? ''
  const correct = picked === page.answer
  const lines: Line[] = [
    [correct ? 'Yes, exactly right!' : `Not quite, but that is how we learn. The answer is: ${right}.`, title(correct ? 'Correct!' : 'Not quite')],
    [page.why ?? '', write('a', words(right).length > 9 ? gist(right, 60) : right, correct ? 'green' : 'blue')],
    [correct ? 'Nice work. Let us carry on.' : 'Remember that one, it may come back in the quiz.', point('a', correct ? 'tick' : 'circle', correct ? 'green' : 'red')],
  ]
  return { page: board(correct ? 'Correct!' : 'Not quite', lines), verdict: correct ? 'correct' : 'incorrect' }
}
