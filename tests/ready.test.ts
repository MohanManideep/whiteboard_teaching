import { expect, test } from 'vitest'
import { matchReady, READY } from '../src/ready'
import { writtenAnswer } from '../src/lib/teacher/answer'
import { checkLesson } from './check'

for (const course of READY)
  test(`ready-made: ${course.title}`, async () => {
    const topics = await course.load()
    expect(topics.length).toBeGreaterThan(0)
    for (const t of topics) {
      const lesson = checkLesson(t.lesson, t.title)
      expect(lesson.quiz?.questions.length, t.title).toBeGreaterThanOrEqual(3)
      expect(lesson.pages.length, t.title).toBeGreaterThanOrEqual(3)
      if (t.deeper) checkLesson({ ...t.lesson, pages: [...t.lesson.pages, ...t.deeper] }, `${t.title}, deeper`)
      // Each way of asking must find its own answer.
      expect(t.answers?.length, t.title).toBeGreaterThanOrEqual(3)
      for (const [asks, facts] of t.answers ?? [])
        for (const ask of asks) expect(JSON.stringify(writtenAnswer(ask, t.answers!, t.title)), `${t.title}: ${ask}`).toContain(facts[0].slice(0, 30))
    }
  })

test('finds the ready-made course for what people type', () => {
  expect(matchReady('Photosynthesis')?.id).toBe('photosynthesis')
  expect(matchReady('what is Bayes’ theorem?')?.id).toBe('bayes')
  expect(matchReady('explain the French Revolution')?.id).toBe('french-revolution')
  expect(matchReady('How neural networks learn')?.id).toBe('neural-networks')
  expect(matchReady('Volcanoes')?.id).toBe('volcanoes')
  expect(matchReady('second world war')?.id).toBe('world-war-2')
  expect(matchReady('WW2')?.id).toBe('world-war-2')
  expect(matchReady('law of supply')?.id).toBe('supply-demand')
  expect(matchReady("ohm's law")?.id).toBe('electricity')
})

test('forgives a slip of the finger, but keeps other topics apart', () => {
  expect(matchReady('fotosynthesis')).toBeUndefined()
  expect(matchReady('photosynthsis')?.id).toBe('photosynthesis')
  expect(matchReady('pythagorus theorem')?.id).toBe('pythagoras')
  for (const other of ['Tectonic plates', 'Russian revolution', 'World War I', 'world war 1', 'World War', 'human rights', 'network security', 'Newton fractal', 'heart attack', 'learning Spanish'])
    expect(matchReady(other), other).toBeUndefined()
})
