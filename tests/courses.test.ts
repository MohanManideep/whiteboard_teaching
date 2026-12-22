import { expect, test } from 'vitest'
import { readBackup } from '../src/lib/backup'
import { newId, type Course } from '../src/lib/library'
import { textSource } from '../src/lib/material'
import { answerFromBoards } from '../src/lib/teacher/answer'
import { instantLesson, instantPlan, readyPlan } from '../src/lib/teacher/tutor'
import { checkLesson } from './check'

const topic = (name: string) => ({ sources: [{ kind: 'topic' as const, name }] })

test('ready-made topics and maths need no AI, other topics do', async () => {
  expect((await instantPlan(topic('Photosynthesis')))?.readyId).toBe('photosynthesis')
  expect((await instantPlan(topic('2x + 3 = 7')))?.title).toContain('2x + 3 = 7')
  expect(await instantPlan(topic('Tectonic plates'))).toBeNull()
  expect(await instantPlan({ sources: [textSource('Photosynthesis')] })).toBeNull()
})

test('beginners get the details on request, others get them at once', async () => {
  const course = await readyPlan('volcanoes')
  const name = course.outline.topics[0].title
  const first = (await instantLesson(course, name, true))!
  const full = (await instantLesson(course, name, false))!
  expect(first.more?.length).toBeGreaterThan(0)
  expect(full.more).toBeUndefined()
  expect(full.lesson.pages).toHaveLength(first.lesson.pages.length + first.more!.length)
})

test('beginners first hear the idea behind an equation', async () => {
  for (const problem of ['2x + 3 = 7', '2x + 3 > 7', '2x + y = 7, x - y = 2']) {
    const slow = checkLesson((await instantLesson({}, problem, true))!.lesson, problem)
    const quick = (await instantLesson({}, problem, false))!.lesson
    expect(slow.pages.length, problem).toBe(quick.pages.length + 1)
    expect(slow.pages[0].title).toBe('First, the idea')
  }
})

test('"why does this work?" is answered from the board on screen', async () => {
  const course = await readyPlan('electricity')
  const { lesson } = (await instantLesson(course, course.outline.topics[0].title))!
  const page = lesson.pages[2]
  const reply = answerFromBoards('Why does this work?', lesson, lesson.pages, page)
  expect(reply?.beats.some((b) => page.beats.some((own) => own.say === b.say) || b.say === page.why)).toBe(true)
})

test('a backup comes back whole, and broken parts are left out', async () => {
  const plan = await readyPlan('newton')
  const name = plan.outline.topics[0].title
  const { lesson } = (await instantLesson(plan, name))!
  const course: Course = { id: newId(), ...plan, topics: { [name]: { lesson, pages: lesson.pages, index: 2, qa: [], by: 'ready' } }, createdAt: 1, updatedAt: 2 }
  const file = (courses: unknown[]) => JSON.stringify({ app: 'whiteboard-tutor', version: 1, savedAt: '', courses })
  const [back] = await readBackup(file([course, { id: 'x' }]))
  expect(back.topics[name].pages).toEqual(lesson.pages)
  expect(back.topics[name].index).toBe(2)
  const broken = { ...course, topics: { [name]: { ...course.topics[name], index: 99 } }, material: { sources: [{ kind: 'text', name: 'a', data: 'b', url: 'javascript:alert(1)' }] } }
  const [mended] = await readBackup(file([broken]))
  expect(mended.topics).toEqual({})
  expect(mended.material.sources[0]).toEqual({ kind: 'text', name: 'a', data: 'b', url: undefined })
  await expect(readBackup('not a file')).rejects.toThrow('not a backup')
  await expect(readBackup('{"app":"other"}')).rejects.toThrow('not a backup')
})
