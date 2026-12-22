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
const DEFINE = new RegExp(`^${TERM}(?:,[^,]{2,40},)?\\s+(?:is|are|was|were|means|refers? to|is defined as|are defined as|can be defined as|is called|is known as)\\s+((?:an?|the|any|one of|when|how|what|where)\\s.{12,})$`, 'iu')
const PRONOUN = /^(it|they|this|these|those|that|he|she|its|their|his|her|such|both|here|there|another|other|others|one|some|(?:in|during|at|for|by|from|to|on|with|because of) (?:this|these|that|those|it|its|their|them|such))\b/i
const NOT_A_TERM = /^(it|this|that|these|those|they|there|he|she|we|you|one|here|what|which|who|another|example|reason|result|first|second|last|next|most|many|some|all|each|goal|aim|purpose|idea|problem|question|answer|following|main|other|both|such|around|above|below|under|in|on|at|with|without|for|from|by|to|of|when|if|although|while|because|as|since|after|before|during|unlike|like|inside|within|between|among|today|now)\b/i
const PARTS =
  /^(.{3,60}?)\s+(?:consists? of|(?:is|are) made (?:up )?of|(?:is|are) composed of|comprises?|(?:is|are) divided into|(?:is|are) split into|contains?|includes?|has (?:two|three|four|five) (?:main )?(?:parts|types|stages|components|branches)[:,]?|come in)\s+(.+)$/i
const CAUSE: [RegExp, boolean][] = [
  [/^(.{8,110}?),?\s+(?:causes?|caused|leads? to|led to|results? in|resulted in|produces?|triggers?|triggered|brings? about|gives? rise to)\s+(.{6,})$/i, false],
  [/^(.{10,}?),?\s+(?:because of|because|due to|as a result of|owing to)\s+(.{6,})$/i, true],
  [/^(?:Because|Since|When|If)\s+(.{8,90}?),\s+(?:then\s+)?(.{10,})$/, false],
]

/** Shortens a sentence to something a teacher could say in one breath; empty when that is not possible. */
export function speakableSentence(sentence: string): string {
  let s = clean(sentence).replace(/^[-–•*]\s*/, '')
  if (wordCount(s) > MAX_SAY) {
    const semi = s.indexOf('; ')
    if (semi > 40) s = `${s.slice(0, semi)}.`
  }
  if (wordCount(s) > MAX_SAY) {
    const cuts = [...s.matchAll(/,\s+(?=(?:which|and|but|while|whereas|where|with|including|such as|so|although|as)\b)|\s+[–—]\s+/g)].map((m) => m.index)
    const cut = cuts.filter((i) => wordCount(s.slice(0, i)) >= 8 && wordCount(s.slice(0, i)) <= MAX_SAY).pop()
    if (cut === undefined) return ''
    s = `${s.slice(0, cut)}.`
  }
  s = capital(s.trim())
  return /[.!?。！？।…]["'”’)]?$/.test(s) ? s : `${s.replace(/[:;,]$/, '')}.`
}

/** Splits "a, b and c" into its items; empty when it is not a short, clean list. */
function enumeration(text: string): string[] {
  const body = text.replace(/[.!?]$/, '').replace(/^(?:the |both |mainly |mostly )?(?:following|two|three|four|five|several)[^:]*:\s*/i, '')
  const items = body
    .split(/,\s*(?:and|or|as well as)\s+|,\s+|\s+(?:and|as well as)\s+/i)
    .map((x) => dropArticle(x.trim()))
    .filter(Boolean)
  return items.length >= 2 && items.length <= 6 && items.every((x) => wordCount(x) <= 5 && x.length <= 34) ? items : []
}

/** Drops an opening like "In summer," or "When the light is strong,". */
const INTRO = /^(?:In|By|During|Since|After|Before|Around|When|If|As|While|Although|Unlike|Despite|Because|At|On|For)\s[^,]{2,60},\s+/
function short(s: string, max: number): string {
  const all = telegraph(dropArticle(s.replace(INTRO, '')))
  const cut = gist(all, max)
  // "Volcanoes are not found" says something wrong when the rest of the sentence is missing, and "are found" says nothing.
  const broken = cut.length < all.length - 1 && /\b(?:not|never|no|nor|cannot|rarely|hardly|few|only)\b|n't\b|\b(?:is|are|was|were|be|been) (?:\p{L}+ed|found|made|known|seen|built)$/iu.test(all.slice(0, cut.length + 1).trim())
  return capital(broken ? gist(all, 110) : cut)
}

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
  if (d && !NOT_A_TERM.test(d[1]) && wordCount(d[1]) <= 5 && !/\b(of|in|that|for)\b/i.test(d[1].slice(-4))) {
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
    return { ...p, kind: 'cause', cause: short(cause, 44), effect: short(effect, 44) }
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
  const items = list.slice(from, Math.min(to, from + 5)).map((s) => capital(short(clean(s).replace(STEP_ONE, '').replace(STEP_ON, ''), 44)))
  return items.every((x) => x.length > 3) && told.every(Boolean) ? { from, to, items, told } : null
}

/** Everything worth teaching in a text, in the order it comes, each with a score for how much it matters. */
export function findPoints(sections: Section[], terms: Phrase[], language: string, topic: string): Point[] {
  const english = language === 'en'
  const weight = new Map<string, number>()
  for (const t of terms.slice(0, 25)) for (const s of t.stems) weight.set(s, Math.max(weight.get(s) ?? 0, Math.sqrt(t.score)))
  const points: Point[] = []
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
            return { when: y ?? '', what: short(found ? found[1] : plain, 46), say: speakableSentence(s) }
          })
          events.sort((x, y) => Number(x.when) - Number(y.when))
          if (events.every((e) => e.what.length > 6 && e.say)) add({ kind: 'dates', say: '', events, order: order++, score: 0, term: section.title })
        }
        const steps = english ? toldSteps(list) : null
        if (steps) add({ kind: 'steps', say: '', items: steps.items, told: steps.told, order: order++, score: 0, term: section.title })
        list.forEach((s, i) => {
          if (steps && i >= steps.from && i < steps.to) return
          const p = classify(s, order++, english)
          if (p && i === 0 && bi === 0) p.score += 0.8
          add(p)
        })
      }
    }
    order += 10
  }
  const topicStems = new Set(keyStems(topic, language))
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
    if (PRONOUN.test(p.say)) p.score -= 2.2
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

/** A short note for the board that carries the sentence's point. */
export function note(say: string): string {
  return `- ${short(say.replace(/^There (?:is|are|was|were) /, '').replace(/^\p{L}+(?: \p{L}+)?, /u, (m) => (telegraph(m) ? m : '')), 52)}`
}

const OPENERS: Partial<Record<Kind, string[]>> = {
  example: ["Here's an example.", 'Let me make that concrete.'],
  cause: ["And here's the why.", 'Watch what leads to what.'],
  contrast: ['Careful, there is a difference here.', "Don't mix these up."],
  number: ["Here's a number to remember."],
  fact: ['', '', "Now here's the next piece.", '', 'Notice this.'],
  define: ['', "Here's a term you need.", "Let's be clear about this word."],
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
    return opener && wordCount(p.say) <= 24 ? `${opener} ${p.say}` : p.say
  }

  private causeNote(p: Point): string {
    if (p.kind !== 'cause' || !p.effect) return note(p.say)
    const both = `- ${p.cause} → ${p.effect}`
    return both.length <= 56 ? both : note(p.effect)
  }

  add(p: Point) {
    const { page } = this
    const en = this.english
    const fig = `d${this.pages.length}`
    page.used.push(p)
    switch (p.kind) {
      case 'define': {
        const id = this.id()
        page.lines.push([this.say(p), write(id, `${capital(p.term ?? '')}: ${gist(telegraph(p.gloss ?? ''), Math.max(26, 58 - (p.term ?? '').length))}`, 'blue')])
        if (en) page.lines.push([`Keep that meaning of ${this.low(p.term ?? '')} in mind.`, point(id, 'underline')])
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
        if (!page.figure && p.cause && p.effect) {
          page.lines.push([this.say(p), draw(fig, causeEffect(p.cause, p.effect))])
          page.lines.push(['Follow the arrow: this one leads to that one.', point(`${fig}.leads`, 'circle')])
          page.figure = true
          return
        }
        break
      }
    }
    const id = this.id()
    page.lines.push([this.say(p), write(id, this.causeNote(p), p.kind === 'contrast' ? 'red' : p.kind === 'number' || p.kind === 'example' ? 'green' : 'black')])
    page.notes++
    if (p.kind === 'number') page.lines[page.lines.length - 1][1]!.color = 'green'
  }

  full(p: Point) {
    const special = p.kind === 'steps' || p.kind === 'parts' || p.kind === 'dates'
    return this.page.notes >= 5 || this.page.lines.length >= 10 || (special && (this.page.figure || this.page.notes >= 4))
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const BLANK = '_____'

/** Terms that could stand in for the right answer: alike in shape, but not in the sentence itself. */
function decoys(term: string, sentence: string, terms: Phrase[], random: () => number, count = 3): string[] {
  const own = new Set(keyStems(term))
  const near = new Set(keyStems(sentence))
  const plural = /s$/i.test(term)
  const name = /^\p{Lu}/u.test(term)
  const fits = terms.filter((t) => t.text.toLowerCase() !== term.toLowerCase() && t.text.length > 2 && !t.stems.some((s) => own.has(s) || near.has(s)))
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
  if (!p.say || wordCount(p.say) < 6 || PRONOUN.test(p.say) || p.say.includes('$')) return null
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
    return make(year[1], steps.map((d) => String(y + d)), `${BLANK_IN(p.say, year[1])}`)
  }
  const inside = terms
    .slice(0, 20)
    .map((t) => ({ t, m: new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(t.text)}(?![\\p{L}\\p{N}])`, 'iu').exec(p.say) }))
    .filter((x) => x.m && x.m[0].length > 3)
  // Ask for the last key term of the sentence: the start already says what it is about.
  const pick = inside.sort((a, b) => (b.m?.index ?? 0) - (a.m?.index ?? 0))[0]
  if (!pick?.m) return null
  const right = pick.m[0]
  return make(right, decoys(right, p.say, terms, random), BLANK_IN(p.say, right))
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
  for (const p of ranked) {
    if (questions.length >= 5) break
    const q = gapQuestion(p, terms, random)
    if (!q || avoid.has(q.ask) || answers.has(q.options[q.answer].toLowerCase())) continue
    answers.add(q.options[q.answer].toLowerCase())
    questions.push({ question: q.ask, options: q.options, answer: q.answer, explanation: p.say })
  }
  const summary = ranked.slice(0, 5).sort((a, b) => a.order - b.order).map((p) => p.say)
  return { questions, summary }
}

/** Makes a whole lesson from sections of text. Null when there is too little to teach from. */
export function buildLesson(topic: string, sections: Section[], language: string, context: Section[] = sections): Lesson | null {
  const text = sections.map(sectionText).join('\n')
  const english = language === 'en'
  const terms = keyPhrases(text, language, topic)
  const wider = context === sections ? terms : [...terms, ...keyPhrases(context.map(sectionText).join('\n'), language).slice(0, 40)]
  const points = findPoints(sections, terms, language, topic)
  if (!points.length) return null
  const name = topic.replace(/\s\(\d+\)$/, '')
  const plain = dropArticle(name.split(':').pop()?.trim() || name)

  const max = Math.min(14, Math.max(5, Math.round(points.length * 0.6)))
  const topicStems = new Set(keyStems(plain, language))
  const main =
    points.filter((p) => p.kind === 'define' && keyStems(p.term ?? '', language).some((s) => topicStems.has(s))).sort((a, b) => a.order - b.order)[0] ??
    points.find((p) => p.kind === 'steps') ??
    points.find((p) => p.say && !PRONOUN.test(p.say) && p.score > 1) ??
    points[0]
  const chosen = points
    .filter((p) => p !== main && p.score > 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .sort((a, b) => a.order - b.order)

  const w = new Writer(english, text)
  // Board 1: the idea, and a map of the words that matter.
  w.open(name, english ? `Our topic today: ${/^\p{Lu}\p{Ll}/u.test(plain) && !/\s\p{Lu}/u.test(plain) ? plain[0].toLowerCase() + plain.slice(1) : plain}. Let's start with the big picture.` : `${name}.`)
  if (main.say || main.kind === 'steps') w.add(main)
  const candidates = terms.filter((t) => t.text.length <= 30 && !t.stems.every((s) => topicStems.has(s)) && t.count >= (terms[0]?.count > 3 ? 2 : 1)).slice(0, 8)
  // A map of bare words teaches nothing: every word needs a sentence to go with it.
  const about = new Map<Phrase, Point>()
  if (chosen.length > 4)
    for (const t of candidates) {
      const p = chosen.find((x) => x.kind === 'fact' && !PRONOUN.test(x.say) && wordCount(x.say) <= 22 && ![...about.values()].includes(x) && t.stems.every((s) => keyStems(x.say, language).includes(s)))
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
      const lead = p.term ?? wider.find((t) => t.stems.every((x) => keyStems(p.say, language).includes(x)))?.text
      const own = clean(s.title).replace(/^\d+(\.\d+)*\s+/, '')
      const taken = w.pages.some((x) => x.title === own)
      const heading = own && !taken && own !== name ? own : lead && !w.pages.some((x) => x.title === capital(lead)) ? capital(dropArticle(lead)) : `${plain}, part ${w.pages.length + 1}`
      w.open(heading, english ? links[(w.pages.length - 1) % links.length] : `${heading}.`)
      fresh = false
    }
    where = s
    w.add(p)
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
  const top = [main, ...chosen].filter((p) => p.say).sort((a, b) => b.score - a.score).slice(0, 4).sort((a, b) => a.order - b.order)
  if (top.length >= 2 && pages.length > 1) {
    const lines: Line[] = [[english ? "Let's look back at what you learned." : name, title(english ? 'What to remember' : name)]]
    top.forEach((p, i) => {
      const about = p.kind === 'define' ? `what ${w.low(p.term ?? '')} means` : ''
      lines.push([english ? (about ? `You now know ${about}.` : p.say) : p.say, write(`r${i + 1}`, p.kind === 'define' ? `- ${capital(p.term ?? '')}: ${gist(telegraph(p.gloss ?? ''), 30)}` : note(p.say))])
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
