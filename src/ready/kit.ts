import type { Lesson, Page } from '../lib/schema'
import type { WrittenAnswer } from '../lib/teacher/answer'
import { board as page, type Check, type Line } from '../lib/teacher/beats'
import { seeded, shuffled } from '../lib/teacher/text'

export { draw, formula, plot, point, title, write } from '../lib/teacher/beats'

/** A question: the right answer comes first here, and is shuffled in for the learner. */
export type Question = [ask: string, right: string, wrong: string[], why: string]

function toCheck([ask, right, wrong, why]: Question): Check {
  const options = shuffled([right, ...wrong], seeded(ask))
  return { ask, options, answer: options.indexOf(right), why }
}

export const board = (name: string, lines: Line[], question?: Question): Page => page(name, lines, question && toCheck(question))

export function lesson(title: string, pages: Page[], takeaways: string[], questions: Question[]): Lesson {
  return {
    title,
    language: 'en',
    pages,
    quiz: {
      summary: takeaways,
      questions: questions.map((q) => {
        const c = toCheck(q)
        return { question: c.ask, options: c.options, answer: c.answer, explanation: c.why }
      }),
    },
  }
}

export interface ReadyTopic {
  title: string
  description: string
  lesson: Lesson
  /** More boards for learners who want the details; beginners do not get them. */
  deeper?: Page[]
  /** Questions people often ask, with an answer for each. */
  answers?: WrittenAnswer[]
}
