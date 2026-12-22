import katex from 'katex'
import { expect } from 'vitest'
import { compile } from '../src/lib/expr'
import type { Lesson, Page } from '../src/lib/schema'

const math = (tex: string) => katex.renderToString(tex, { throwOnError: true })
const inline = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].forEach((m) => math(m[1]))

/** Fails when a board could not be shown as meant: marks on things that are not there, broken formulas, unanswerable questions. */
export function checkPage(page: Page, where: string): void {
  const ids = new Set<string>()
  expect(page.beats[0].action.type, where).toBe('title')
  for (const { say, action: a } of page.beats) {
    const at = `${where} / ${page.title}: "${say}"`
    expect(say.trim().length, at).toBeGreaterThan(0)
    expect(say, at).not.toMatch(/undefined|NaN|\*\*|\[object/)
    inline(say)
    if (a.type === 'point') expect([...ids], at).toContain(a.target)
    if (a.type === 'title' || a.type === 'write') {
      expect(a.text.trim().length, at).toBeGreaterThan(0)
      inline(a.text)
    }
    if (a.type === 'formula') math(a.text)
    if (a.type === 'plot') a.exprs.forEach((e) => expect(typeof compile(e)(1), at).toBe('number'))
    if (a.id) ids.add(a.id)
    if (a.type === 'sketch') {
      const svg = new DOMParser().parseFromString(a.svg, 'text/html').querySelector('svg')
      expect(svg?.children.length, at).toBeGreaterThan(0)
      svg?.querySelectorAll('[id]').forEach((el) => ids.add(`${a.id}.${el.id}`))
    }
  }
  if (page.check) checkQuestion(page.check, page.options ?? [], page.answer ?? -1, page.why ?? '', where)
}

export function checkQuestion(ask: string, options: string[], answer: number, why: string, where: string): void {
  const at = `${where}: ${ask}`
  expect(options.length, at).toBeGreaterThanOrEqual(3)
  expect(new Set(options.map((o) => o.toLowerCase())).size, at).toBe(options.length)
  expect(options[answer], at).toBeTruthy()
  expect(why.trim().length, at).toBeGreaterThan(0)
  ;[ask, why, ...options].forEach(inline)
}

export function checkLesson(lesson: Lesson | null, where: string): Lesson {
  if (!lesson) throw new Error(`No lesson: ${where}`)
  expect(lesson.pages.length, where).toBeGreaterThan(0)
  lesson.pages.forEach((p) => checkPage(p, where))
  lesson.quiz?.summary.forEach(inline)
  for (const q of lesson.quiz?.questions ?? []) checkQuestion(q.question, q.options, q.answer, q.explanation, `${where} quiz`)
  return lesson
}
