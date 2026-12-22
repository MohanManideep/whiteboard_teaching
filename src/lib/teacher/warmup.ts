import type { Lesson, Page } from '../schema'
import { board, draw, formula, point, title, write } from './beats'

/** For complete beginners: the idea behind a kind of problem, before the steps begin. */

const BALANCE = board('First, the idea', [
  ['Before we start, let us make sure the idea is clear. An equation is like an old kitchen scale.', title('First, the idea')],
  ['It has two sides, and it is in balance.', draw('scale', '<path id="beam" d="M80 110 L320 110 M200 110 L200 215 M155 215 L245 215" stroke="black" stroke-width="4"/><path id="pans" d="M45 160 L80 110 L115 160 Z M285 160 L320 110 L355 160 Z" stroke="blue" stroke-width="3" fill="none"/>')],
  ['The equals sign says: left and right weigh the same.', formula('eq', 'x + 2 = 5', 'black')],
  ['The letter is only a number that we do not know yet. Like a closed bag with something in it.', write('n1', '- A letter = a number we look for', 'blue')],
  ['Now the golden rule: whatever you do on one side, do it on the other side as well. Then it stays in balance.', write('n2', '- Do the same on both sides', 'red')],
  ['Take away two on both sides, and the bag is alone. It holds three.', formula('eq2', 'x = 3', 'green')],
  ['That one rule solves almost every equation. Now to our own problem.', point('n2', 'circle')],
])

const RANGE = board('First, the idea', [
  ['Before we start: this is not an equation. Look at the sign in the middle.', title('First, the idea')],
  ['An equation asks for one exact number. This one asks: which numbers are large enough, or small enough?', write('n1', '- Not one answer, a whole range', 'blue')],
  ['For example, x is greater than three.', formula('a', 'x > 3', 'black')],
  ['Four fits, ten fits, and three point one fits as well. But three itself does not.', write('n2', '- 4, 10 and 3.1 fit, 3 does not')],
  ['With a small line below the sign, the number itself is allowed, too.', formula('b', 'x \\ge 3', 'black')],
  ['The open side of the sign always looks at the larger number, like a hungry mouth.', point('a', 'circle')],
  ['We solve it nearly like an equation, with one trap that I will show you.', write('n3', '- Solve it like an equation, almost')],
])

const PAIR = board('First, the idea', [
  ['Before we start, a little story. Two coffees and one cake cost ten. One coffee and one cake cost seven.', title('First, the idea')],
  ['What does each one cost? With only the first bill you could not say.', formula('a', '2x + y = 10', 'blue')],
  ['With the second one you can.', formula('b', 'x + y = 7', 'green')],
  ['Compare the two bills. The difference is one coffee, and it is three. So a coffee costs three.', formula('c', 'x = 3', 'red')],
  ['And the cake must be four.', formula('d', 'y = 4', 'red')],
  ['That is the whole trick: compare the two, so that one unknown goes away.', write('n1', '- Make one unknown disappear', 'blue')],
  ['Now we do the same with our problem.', point('n1', 'circle')],
])

/** The lesson with an opening board for beginners; sums, graphs and calculus explain their idea already. */
export function withWarmUp(lesson: Lesson, problem: string): Lesson {
  if (!/^Solve\b/.test(lesson.title) || !/[=<>≤≥]/.test(problem)) return lesson
  const first: Page = /[<>≤≥]/.test(problem) ? RANGE : (problem.match(/=/g) ?? []).length > 1 ? PAIR : BALANCE
  return { ...lesson, pages: [first, ...lesson.pages] }
}
