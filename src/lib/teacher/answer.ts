import type { Lesson, Page } from '../schema'
import { board, point, title, write, type Line } from './beats'
import { blockText, type Section } from './doc'
import { note, speakableSentence } from './lesson'
import { capital, clean, gist, keyStems, sentences, words } from './text'

interface Passage {
  text: string
  /** The sentence that follows, for a little more context. */
  next: string
  stems: Set<string>
}

/** Looks a question up in the lesson and the material. Null when they do not say. */
export function answerFromText(question: string, said: string[], sections: Section[], language: string, topic: string): Page | null {
  const wanted = [...new Set(keyStems(question, language))]
  if (!wanted.length) return null
  const passages: Passage[] = []
  const add = (list: string[]) =>
    list.forEach((text, i) => passages.push({ text, next: list[i + 1] ?? '', stems: new Set(keyStems(`${text}`, language)) }))
  for (const s of sections) for (const b of s.blocks) if (b.kind !== 'formula') add(sentences(blockText(b)))
  for (const s of said) add(sentences(clean(s)))
  const total = passages.length
  if (!total) return null
  const rarity = new Map(wanted.map((w) => [w, Math.log(1 + total / (1 + passages.filter((p) => p.stems.has(w)).length))]))
  const all = [...rarity.values()].reduce((a, b) => a + b, 0)
  const asksWhat = /^\s*(what|who)\b.*\b(is|are|was|were|does .* mean)\b/i.test(question)
  const asksWhy = /^\s*why\b|\breason\b|\bcause/i.test(question)
  const asksWhen = /^\s*when\b|\bwhat year\b/i.test(question)
  const subject = wanted[wanted.length - 1]
  const scored = passages
    .map((p) => {
      let hit = 0
      for (const w of wanted) if (p.stems.has(w)) hit += rarity.get(w) ?? 0
      const cover = hit / all
      let score = cover
      if (asksWhat && new RegExp(`^(?:the |an? )?[^,.]{0,30}\\b(is|are|was|were|means|refers)\\b`, 'i').test(p.text) && keyStems(p.text.slice(0, 40), language).includes(subject)) score += 0.35
      if (asksWhy && /\b(because|due to|since|so that|therefore|causes?|leads? to|results? in|as a result|reason)\b/i.test(p.text)) score += 0.3
      if (asksWhen && /\b(1\d{3}|20\d{2})\b/.test(p.text)) score += 0.3
      return { p, cover, score }
    })
    .filter((x) => x.cover >= 0.6)
    .sort((a, b) => b.score - a.score)
  if (!scored.length) return null
  // "Why" and "when" need a sentence that actually gives a reason or a date.
  if ((asksWhy || asksWhen) && scored[0].score < scored[0].cover + 0.3) return null
  const picked: string[] = []
  for (const { p } of scored) {
    for (const t of picked.length ? [p.text] : [p.text, p.next]) {
      const s = t && speakableSentence(t)
      if (s && words(s).length >= 4 && !picked.includes(s)) picked.push(s)
    }
    if (picked.length >= 3) break
  }
  return picked.length ? answerBoard(question, picked.slice(0, 3), 'Good question. Here is what we know.', topic) : null
}

const REASON = /\b(because|due to|since|so that|that is why|this is why|therefore|causes?|leads? to|results? in|as a result|reason|to (?:keep|make|stop|protect|avoid|get)|without|needs?|so)\b/i

/** Things a learner says about the board in front of them, without naming anything. */
const ABOUT_THIS =
  /^(?:but |so |and |ok |okay )?(?:why(?: is (?:it|this|that)(?: (?:true|so|right|like that))?| does (?:it|this|that) work| do we do (?:it|this|that))?|how(?: does (?:it|this|that) work| come| so)?|(?:can|could) you (?:please )?(?:explain|repeat|say)(?: (?:it|this|that))?(?: again| more simply| in other words)?|(?:please )?(?:explain|repeat)(?: (?:it|this|that))?(?: again| more simply| in other words)?|(?:once more|again)(?: please)?|i (?:do not|don'?t) (?:understand|get)(?: (?:it|this|that))?|what does (?:it|this|that) mean|what do you mean|i am (?:confused|lost)|huh)$/i
const WANTS_EXAMPLE = /\b(?:(?:an?|another|one more|more|any|some)\s+(?:\w+\s+)?examples?|for example|example please)\b/i
const IS_EXAMPLE = /\b(for example|for instance|such as|imagine|think of|suppose|picture|let us (?:say|try)|let's (?:say|try)|say you|you know this from|like a|like an)\b/i

/** What a board says, without its opening and its marks. */
const pointsOf = (page: Page) => page.beats.filter((b) => b.action.type !== 'title' && b.action.type !== 'point' && b.say.length > 25).map((b) => b.say)

/**
 * Answers from the boards of the lesson itself: "why does this work?" is about the board on screen,
 * and other questions go to the few sentences that talk about the same things.
 */
export function answerFromBoards(question: string, lesson: Pick<Lesson, 'title' | 'language' | 'quiz'>, pages: Page[], current: Page | undefined): Page | null {
  const q = question.trim().replace(/[?!.\s]+$/, '')
  const { language } = lesson
  const own = pages.filter((p) => p.beats.length)
  const here = current && own.includes(current) ? current : [...own.slice(0, Math.max(0, own.indexOf(current as Page)))].pop() ?? own[0]
  const extra = WANTS_EXAMPLE.test(q) ? keyStems(q.replace(/\b(?:examples?|give|show|another|more|please|me)\b/gi, ' '), language) : []
  if (WANTS_EXAMPLE.test(q) && !extra.length) {
    // The nearest example that is not on this board, then one from this board.
    const at = Math.max(0, own.indexOf(here))
    const ordered = [...own.slice(at + 1), ...own.slice(0, at), here]
    for (const p of ordered) {
      const i = p?.beats.findIndex((b) => b.action.type !== 'title' && IS_EXAMPLE.test(b.say)) ?? -1
      if (p && i >= 0) return answerBoard(question, p.beats.slice(i, i + 3).filter((b) => b.action.type !== 'point').map((b) => b.say), 'Of course. Here is an example from our lesson.', lesson.title)
    }
    return null
  }
  if (here && ABOUT_THIS.test(q)) {
    const all = pointsOf(here)
    const reasons = /^\W*(?:but |so |and )?(?:why|how)\b/i.test(q) ? all.filter((s) => REASON.test(s)) : []
    const facts = [...new Set([...reasons, ...(here.why ? [here.why] : []), ...all])].slice(0, 3)
    return facts.length ? answerBoard(question, all.filter((s) => facts.includes(s)).concat(facts.filter((f) => !all.includes(f))), 'Let us go through this board once more, slowly. These are the points that matter.', lesson.title) : null
  }

  const wanted = [...new Set(keyStems(question, language))]
  if (!wanted.length) return null
  const asksWhy = /^\s*(?:but |so |and )?why\b|\breason\b|\bcause/i.test(question)
  const asksWhen = /^\s*when (?:was|were|did|is)\b|\bwhat year\b/i.test(question)
  /** Up to three neighbouring sentences that together cover the question. */
  const windows: { lines: string[]; stems: Set<string>; core: Set<string> }[] = []
  const add = (lines: string[], shown: string) => windows.push({ lines, stems: new Set(keyStems(`${lines.join(' ')} ${shown}`, language)), core: new Set(keyStems(lines[0], language)) })
  for (const p of own) {
    const beats = p.beats.filter((b) => b.action.type !== 'title')
    beats.forEach((b, i) => {
      if (b.say.length < 20) return
      const near = beats.slice(i, i + 3)
      for (let n = 1; n <= near.length; n++) add(near.slice(0, n).map((x) => x.say), near.slice(0, n).map((x) => x.action.text).join(' '))
    })
    if (p.why) add([p.why], `${p.check} ${p.options?.[p.answer ?? 0] ?? ''}`)
  }
  for (const x of lesson.quiz?.questions ?? []) if (x.explanation.length > 20) add([x.explanation], `${x.question} ${x.options[x.answer] ?? ''}`)
  for (const line of lesson.quiz?.summary ?? []) add([line], '')
  if (!windows.length) return null
  const weight = new Map(wanted.map((w) => [w, Math.log(1 + windows.length / (1 + windows.filter((x) => x.stems.has(w)).length))]))
  const all = [...weight.values()].reduce((a, b) => a + b, 0)
  const best = windows
    .map((x) => {
      const sum = (set: Set<string>) => wanted.reduce((n, w) => n + (set.has(w) ? (weight.get(w) ?? 0) : 0), 0) / all
      const cover = sum(x.stems)
      const text = x.lines.join(' ')
      const fits = asksWhy ? REASON.test(text) : asksWhen ? /\b1\d{3}\b|\b20\d{2}\b/.test(text) : true
      return { x, cover, score: cover + 0.25 * sum(x.core) - 0.06 * x.lines.length + (fits ? 0.2 : -0.3) }
    })
    .filter((y) => y.cover >= 0.62)
    .sort((a, b) => b.score - a.score)[0]
  if (!best || (asksWhen && !/\d{3}/.test(best.x.lines.join(' ')))) return null
  return answerBoard(question, best.x.lines, 'Good question. We touched on this in the lesson.', lesson.title)
}

/** An answer somebody wrote by hand: the ways people ask, and what to say. */
export type WrittenAnswer = [asks: string[], facts: string[]]

/** The written answer whose question is closest to this one; null when none is close. */
export function writtenAnswer(question: string, answers: WrittenAnswer[], topic: string): Page | null {
  const kind = (s: string) => /^\W*(?:but |so |and )?(why|when|who|where|how|what)\b/i.exec(s)?.[1].toLowerCase() ?? ''
  const plain = (s: string) => (s.toLowerCase().replace(/[’`]/g, "'").replace(/\b(?:please|the|a|an|so|but|and)\b/g, ' ').match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')
  const asked = plain(question)
  const same = answers.find(([asks]) => asks.some((ask) => plain(ask) === asked))
  if (same) return answerBoard(question, same[1], 'Good question.', topic, (f) => `- ${gist(f, 72)}`)
  const wanted = new Set(keyStems(question))
  if (!wanted.size) return null
  // Small words ("up", "down", "see") decide between answers about the same thing.
  const every = new Set(asked.split(' '))
  let best: { facts: string[]; score: number } | null = null
  for (const [asks, facts] of answers)
    for (const ask of asks) {
      const stems = new Set(keyStems(ask))
      if (!stems.size) continue
      const both = [...wanted].filter((w) => stems.has(w)).length
      const small = new Set(plain(ask).split(' '))
      const shared = [...small].filter((w) => every.has(w)).length / Math.max(small.size, every.size)
      const score = both / stems.size + both / wanted.size + shared + (kind(ask) && kind(ask) === kind(question) ? 0.25 : 0)
      if (both / stems.size >= 0.99 && both / wanted.size >= 0.5 && (!best || score > best.score)) best = { facts, score }
    }
  return best && answerBoard(question, best.facts, 'Good question.', topic, (f) => `- ${gist(f, 72)}`)
}

export function answerBoard(question: string, facts: string[], opening: string, topic: string, shorten: (fact: string) => string = note): Page {
  const lines: Line[] = [[opening, title(capital(gist(question.replace(/\?+$/, ''), 42)) + '?')]]
  facts.forEach((f, i) => lines.push([f, write(`a${i + 1}`, shorten(f), i ? 'black' : 'blue')]))
  lines.push([`So that is the key point. Now back to ${gist(topic, 40)}.`, point('a1', 'circle')])
  return board('Your question', lines)
}

export function unknownBoard(question: string, topic: string, canAskAi: boolean): Page {
  return board('Your question', [
    ['That is a good question, and I have to be honest: my material does not answer it.', title(capital(gist(question.replace(/\?+$/, ''), 42)) + '?')],
    ['Try asking about one word or idea, for example: what is, and then the word.', write('a1', '- Try: What is ...?', 'blue')],
    [canAskAi ? 'You can also switch to the AI teacher in Settings for open questions like this.' : 'You could also add notes or a file about it as a new course.', write('a2', canAskAi ? '- Or: AI teacher in Settings' : '- Or: add notes about it', 'black')],
    [`For now, back to ${gist(topic, 40)}.`],
  ])
}
