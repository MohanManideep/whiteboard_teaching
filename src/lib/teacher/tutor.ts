import { matchReady, pickTopic, readyCourse } from '../../ready'
import type { ReadyTopic } from '../../ready/kit'
import type { Course, TopicProgress } from '../library'
import { hasLinks, readPdfText, type Material, type Source } from '../material'
import type { Lesson, Outline, Page } from '../schema'
import { answerBoard, answerFromBoards, answerFromText, unknownBoard, writtenAnswer } from './answer'
import { findSections, planTopics, readMaterial, type Section } from './doc'
import { buildLesson } from './lesson'
import { looksLikeMaths, solve } from './solver'
import { sentences } from './text'
import { withWarmUp } from './warmup'
import { articleSource, findArticle, lookUp, readLink } from './wiki'

/** The built-in teacher: plans courses, writes lessons and answers questions with plain code, without any AI. */

type Status = (text: string) => void

export interface Plan {
  title: string
  material: Material
  outline: Outline
  readyId?: string
}

export async function readyPlan(id: string): Promise<Plan> {
  const course = readyCourse(id)
  if (!course) throw new Error('This ready-made course does not exist any more.')
  const topics = await course.load()
  return {
    title: course.title,
    readyId: id,
    material: { sources: [{ kind: 'topic', name: course.title }] },
    outline: { title: course.title, summary: course.summary, topics: topics.map(({ title, description }) => ({ title, description })) },
  }
}

/** Reads the links that can be read without AI. With `strict`, a link that cannot be read is an error; otherwise it is left as it is. */
export async function readLinks(m: Material, onStatus: Status, strict: boolean): Promise<Material> {
  if (!hasLinks(m)) return m
  const sources: Source[] = []
  for (const s of m.sources) {
    if (s.kind !== 'link') {
      sources.push(s)
      continue
    }
    onStatus(`Reading ${s.name}...`)
    try {
      sources.push(await readLink(s.url))
    } catch (e) {
      if (strict) throw e
      sources.push(s)
    }
  }
  return { sources }
}

/** The outline a document already has, when its headings make one. */
export function outlineFromHeadings(m: Material): Outline | null {
  if (m.sources.some((s) => s.kind === 'topic' || (s.kind === 'pdf' && !s.text?.trim()))) return null
  const doc = readMaterial(m)
  const topics = planTopics(doc)
  return doc.sections.length >= 3 && topics.length >= 3 ? toOutline(doc.title, topics) : null
}

const toOutline = (title: string, topics: { title: string; description: string }[]): Outline => ({
  title,
  summary: topics.length === 1 ? 'One lesson.' : `${topics.length} short lessons, in order.`,
  topics: topics.map((t) => ({ title: t.title, description: t.description })),
})

const TOO_LITTLE = 'There is too little text in this to teach from. Add some more notes, or try a topic instead.'

const cannotSolve = (problem: string) =>
  `I can see that "${problem}" is a maths problem, but the built-in teacher cannot work out this kind yet. It can do sums, fractions, equations, inequalities, two equations with x and y, derivatives, integrals and graphs. Try writing it another way, or use an AI teacher.`

/** The course for a topic that needs neither AI nor the internet: a ready-made one or a worked maths problem. */
export async function instantPlan(given: Material): Promise<Plan | null> {
  const only = given.sources.length === 1 ? given.sources[0] : null
  if (only?.kind !== 'topic') return null
  const ready = matchReady(only.name)
  if (ready) return readyPlan(ready.id)
  const solved = solve(only.name)
  return (
    solved && {
      title: solved.title,
      material: given,
      outline: { title: solved.title, summary: 'Worked out step by step.', topics: [{ title: only.name, description: solved.quiz?.summary[0] ?? '' }] },
    }
  )
}

/** Turns what the learner gave into a course. */
export async function plan(given: Material, simple: boolean, onStatus: Status): Promise<Plan> {
  const instant = await instantPlan(given)
  if (instant) return instant
  const only = given.sources.length === 1 ? given.sources[0] : null
  if (only?.kind === 'topic' && looksLikeMaths(only.name)) throw new Error(cannotSolve(only.name))
  const linked = await readLinks(given, onStatus, true)
  const sources: Source[] = []
  for (const s of (await readPdfText(linked, onStatus)).sources) {
    if (s.kind === 'pdf' && !s.text?.trim())
      throw new Error(`"${s.name}" is made of scanned pictures, and the built-in teacher can only read text. Use a PDF with selectable text, or switch to an AI teacher.`)
    if (s.kind !== 'topic') {
      sources.push(s)
      continue
    }
    onStatus(`Looking up "${s.name}" on Wikipedia...`)
    sources.push(articleSource(await findArticle(s.name, simple)))
  }
  const material = { sources }
  const doc = readMaterial(material)
  const topics = planTopics(doc)
  if (!topics.length || (topics.length === 1 && !buildLesson(topics[0].title, topics[0].sections, doc.language))) throw new Error(TOO_LITTLE)
  return { title: doc.title, material, outline: toOutline(doc.title, topics) }
}

export interface Written {
  lesson: Lesson
  by: 'ready' | 'builtin'
  /** Boards with more detail, for later. */
  more?: Page[]
}

/** A ready-made lesson at the learner's level: beginners get the details when they ask for more. */
const atLevel = (t: ReadyTopic, beginner: boolean): Written =>
  beginner || !t.deeper
    ? { lesson: t.lesson, by: 'ready', more: t.deeper }
    : { lesson: { ...t.lesson, pages: [...t.lesson.pages, ...t.deeper] }, by: 'ready' }

/** Lessons that need nothing but this app: ready-made ones and worked maths problems. */
export async function instantLesson(course: Pick<Course, 'readyId'>, topic: string, beginner = true): Promise<Written | null> {
  const own = (await readyCourse(course.readyId)?.load())?.find((t) => t.title === topic)
  if (own) return atLevel(own, beginner)
  const solved = solve(topic)
  return solved && { lesson: beginner ? withWarmUp(solved, topic) : solved, by: 'builtin' }
}

export async function writeLesson(course: Course, topic: string, { simple, beginner }: { simple: boolean; beginner: boolean }, onStatus: Status): Promise<Written> {
  const instant = await instantLesson(course, topic, beginner)
  if (instant) return instant
  const doc = readMaterial(await readPdfText(course.material, onStatus))
  const planned = planTopics(doc).find((t) => t.title === topic)?.sections
  const from = (sections: Section[], all: Section[], language: string): Written | null => {
    const lesson = sections.length ? buildLesson(topic, sections, language, all) : null
    return lesson && { lesson, by: 'builtin' }
  }
  const found = (planned && from(planned, doc.sections, doc.language)) || from(findSections(doc, topic), doc.sections, doc.language)
  if (found) return found
  if (planned) throw new Error(TOO_LITTLE)
  const ready = matchReady(topic)
  if (ready) return atLevel(pickTopic(await ready.load(), topic), beginner)
  if (looksLikeMaths(topic)) throw new Error(cannotSolve(topic))
  onStatus(`Looking up "${topic}" on Wikipedia...`)
  const article = readMaterial({ sources: [articleSource(await findArticle(topic, simple))] })
  // The opening parts of an article explain what the thing is.
  const written = from(planTopics(article)[0]?.sections ?? [], article.sections, article.language)
  if (!written) throw new Error(`I could not find enough about "${topic}" to teach it. Try other words, or add your own notes.`)
  return written
}

/** Answers from the lesson and the material first, then by calculating, then from Wikipedia. */
export async function answer(course: Course, progress: TopicProgress, question: string, canAskAi: boolean): Promise<Page> {
  const { lesson } = progress
  const topic = lesson.title
  const solved = solve(question)
  if (solved) return solved.pages[0]
  // The lesson may come from a ready-made course even when the learner named the topic inside another one.
  const ready = await (readyCourse(course.readyId) ?? matchReady(topic))?.load()
  const written = ready && writtenAnswer(question, ready.flatMap((t) => t.answers ?? []), topic)
  if (written) return written
  const boards = progress.pages.filter((p) => !p.question && !p.verdict)
  const current = progress.pages.slice(0, progress.index + 1).filter((p) => !p.question && !p.verdict).pop()
  const here = answerFromBoards(question, lesson, boards, current)
  if (here) return here
  const doc = readMaterial(course.material)
  const said = boards.map((p) => p.beats.map((b) => b.say).join(' '))
  const known = answerFromText(question, said, doc.sections, lesson.language, topic)
  if (known) return known
  try {
    const found = await lookUp(question, topic)
    if (found) {
      const facts = sentences(found.text.replace(/^#.*$/gm, '')).slice(0, 3)
      if (facts.length) return answerBoard(question, facts, `That is not in our lesson, so I looked up ${found.title} on Wikipedia.`, topic)
    }
  } catch {
    // Offline: say honestly that the material does not answer it.
  }
  return unknownBoard(question, topic, canAskAi)
}
