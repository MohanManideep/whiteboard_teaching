import { expect, test } from 'vitest'
import { matchReady, READY } from '../src/ready'
import { checkLesson } from './check'

for (const course of READY)
  test(`ready-made: ${course.title}`, async () => {
    const topics = await course.load()
    expect(topics.length).toBeGreaterThan(0)
    for (const t of topics) {
      const lesson = checkLesson(t.lesson, t.title)
      expect(lesson.quiz?.questions.length, t.title).toBeGreaterThanOrEqual(3)
    }
  })

test('finds the ready-made course for what people type', () => {
  expect(matchReady('Photosynthesis')?.id).toBe('photosynthesis')
  expect(matchReady('what is Bayes’ theorem?')?.id).toBe('bayes')
  expect(matchReady('explain the French Revolution')?.id).toBe('french-revolution')
  expect(matchReady('How neural networks learn')?.id).toBe('neural-networks')
  expect(matchReady('Volcanoes')).toBeUndefined()
})
