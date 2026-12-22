import type { Page } from '../schema'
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
  return picked.length ? answerBoard(question, picked.slice(0, 3), `Good question. Here is what we know.`, topic) : null
}

export function answerBoard(question: string, facts: string[], opening: string, topic: string): Page {
  const lines: Line[] = [[opening, title(capital(gist(question.replace(/\?+$/, ''), 42)) + '?')]]
  facts.forEach((f, i) => lines.push([f, write(`a${i + 1}`, note(f), i ? 'black' : 'blue')]))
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
