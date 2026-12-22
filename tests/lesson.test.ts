import { expect, test } from 'vitest'
import type { Course, TopicProgress } from '../src/lib/library'
import { textSource } from '../src/lib/material'
import { answerFromText } from '../src/lib/teacher/answer'
import { parseSections, planTopics, readMaterial } from '../src/lib/teacher/doc'
import { buildLesson, feedbackBoard, note, quizFromPages } from '../src/lib/teacher/lesson'
import { detectLanguage, sentences } from '../src/lib/teacher/text'
import { instantLesson, outlineFromHeadings, plan, readyPlan, writeLesson } from '../src/lib/teacher/tutor'
import { checkLesson, checkPage } from './check'

/** A short document is one lesson; with headings of the same level it becomes several. */
const chapters = () => NOTES.replace(/^## /gm, '# ')

const NOTES = `# Volcanoes

A volcano is an opening in the crust of the Earth where lava, ash and gases escape. Volcanoes form because hot rock below the surface melts and rises. The melted rock is called magma while it is underground, and lava once it reaches the surface.

## Types of volcanoes

There are three main types of volcanoes:

- Shield volcanoes
- Cinder cones
- Stratovolcanoes

A shield volcano is a wide volcano with gentle slopes. It is built by runny lava that flows a long way before it cools. Stratovolcanoes are steep because their lava is thick and cools quickly. Cinder cones are the smallest type, and they grow from blobs of lava thrown into the air.

## How an eruption happens

1. Magma collects in a chamber below the volcano.
2. Gas bubbles build up pressure.
3. The pressure cracks the rock above.
4. Lava, ash and gas burst out of the vent.

When the pressure is high, the eruption is explosive. When the gas can escape easily, the lava flows out calmly.

## Famous eruptions

In 79 AD, Mount Vesuvius buried the city of Pompeii. In 1883, Krakatoa erupted so loudly that people heard it almost 5000 km away. In 1980, Mount St. Helens lost its top in a sideways blast.
`

test('plans topics from headings and teaches each one', () => {
  const doc = readMaterial({ sources: [textSource(chapters())] })
  const topics = planTopics(doc)
  expect(topics.map((t) => t.title)).toContain('Types of volcanoes')
  for (const t of topics) {
    const lesson = checkLesson(buildLesson(t.title, t.sections, doc.language, doc.sections), t.title)
    expect(lesson.pages.length).toBeGreaterThanOrEqual(1)
  }
})

test('draws steps that are told in sentences', () => {
  const text = 'First, magma collects in a chamber. Then gas bubbles build up pressure. Next, the pressure cracks the rock. Finally, lava bursts out of the vent. Scientists measure the ground to warn people.'
  const lesson = checkLesson(buildLesson('How an eruption happens', parseSections(text, 'How an eruption happens'), 'en'), 'steps')
  const says = lesson.pages[0].beats.filter((b) => b.action.type === 'sketch').map((b) => b.say)
  expect(says).toHaveLength(4)
  expect(says[1]).toBe('Then gas bubbles build up pressure.')
})

test('a short note never turns a sentence into its opposite', () => {
  expect(note('Volcanoes are not typically found where two tectonic plates slide past one another.')).toContain('slide past')
  expect(note('Unlike shield volcanoes, stratovolcanoes have a steep profile.')).toBe('- Stratovolcanoes have steep profile')
})

test('gives the same lesson every time', () => {
  const doc = readMaterial({ sources: [textSource(NOTES)] })
  const [t] = planTopics(doc)
  expect(buildLesson(t.title, t.sections, 'en', doc.sections)).toEqual(buildLesson(t.title, t.sections, 'en', doc.sections))
})

test('uses the headings of a document as the outline', () => {
  expect(outlineFromHeadings({ sources: [textSource(chapters())] })?.topics.length).toBeGreaterThanOrEqual(3)
  expect(outlineFromHeadings({ sources: [textSource('Just one short line.')] })).toBeNull()
  expect(outlineFromHeadings({ sources: [{ kind: 'topic', name: 'Volcanoes' }] })).toBeNull()
})

test('answers questions from the notes, and admits when it cannot', () => {
  const sections = parseSections(NOTES, 'Volcanoes')
  const ask = (q: string) => answerFromText(q, [], sections, 'en', 'Volcanoes')
  const page = ask('What is a shield volcano?')
  expect(page?.beats[1].say).toMatch(/wide volcano with gentle slopes/)
  checkPage(page!, 'answer')
  expect(JSON.stringify(ask('Why are stratovolcanoes steep?'))).toContain('thick')
  expect(JSON.stringify(ask('When did Krakatoa erupt?'))).toContain('1883')
  expect(ask('Who won the football match?')).toBeNull()
})

test('feedback on a check says what is right', () => {
  const page = { title: 'x', beats: [], check: 'Which?', options: ['a', 'b', 'c'], answer: 1, why: 'Because b.' }
  expect(feedbackBoard(page, 1).verdict).toBe('correct')
  const wrong = feedbackBoard(page, 0)
  expect(wrong.verdict).toBe('incorrect')
  expect(wrong.page.beats[0].say).toContain('b')
  checkPage(wrong.page, 'feedback')
})

test('makes a quiz for lessons saved without one', () => {
  const doc = readMaterial({ sources: [textSource(NOTES)] })
  const t = planTopics(doc)[0]
  const { pages } = buildLesson(t.title, t.sections, 'en')!
  expect(quizFromPages('Volcanoes', pages, 'en').summary.length).toBeGreaterThan(0)
})

test('plans ready-made and maths courses without the internet', async () => {
  const quiet = () => {}
  expect((await plan({ sources: [{ kind: 'topic', name: 'photosynthesis' }] }, true, quiet)).readyId).toBe('photosynthesis')
  const maths = await plan({ sources: [{ kind: 'topic', name: '2x + 3 = 7' }] }, true, quiet)
  checkLesson((await instantLesson({}, maths.outline.topics[0].title))!.lesson, 'maths')
  const ready = await readyPlan('newton')
  expect((await instantLesson(ready, ready.outline.topics[0].title))?.by).toBe('ready')
})

test('every planned topic of a course can be taught', async () => {
  const p = await plan({ sources: [textSource(NOTES)] }, true, () => {})
  const course: Course = { id: '1', ...p, topics: {} as Record<string, TopicProgress>, createdAt: 0, updatedAt: 0 }
  for (const t of p.outline.topics) checkLesson((await writeLesson(course, t.title, { simple: true, beginner: true }, () => {})).lesson, t.title)
  checkLesson((await writeLesson(course, 'shield volcano', { simple: true, beginner: true }, () => {})).lesson, 'own topic')
})

test('splits sentences without tripping over abbreviations', () => {
  expect(sentences('Dr. Smith measured 3.5 m. It was, e.g. in spring, enough. Good!')).toHaveLength(3)
})

test('tells languages apart', () => {
  expect(detectLanguage(NOTES)).toBe('en')
  expect(detectLanguage('Ein Vulkan ist eine Öffnung in der Erdkruste, aus der Lava und Gase austreten. Die Lava ist sehr heiß und fließt den Berg hinunter.')).toBe('de')
})
