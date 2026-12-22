import { expect, test } from 'vitest'
import { compile, evaluate, parse } from '../src/lib/expr'
import { derive, solve } from '../src/lib/teacher/solver'
import { checkLesson } from './check'

const board = (topic: string) => JSON.stringify(checkLesson(solve(topic), topic))

test.each([
  ['2x + 3 = 7', 'x = 2'],
  ['solve 3(x-2) = 5 - x', '11'],
  ['x² - 5x + 6 = 0', 'x_1 = 3'],
  ['Solve x^2 - 5x + 6 = 0', 'x_2 = 2'],
  ['Derivative of x^2 sin(x)', 'cos'],
  ['derivative of 3x^4 - 2x + 7', '12'],
  ['plot x^2 - 4', 'x^2'],
  ['2 + 3 * 4', '14'],
  ['12/4 + 2^3', '11'],
  ['what is 15% of 80', '12'],
])('works out %s', (topic, answer) => expect(board(topic)).toContain(answer))

test.each(['World War 2', '9/11', '1914-1918', 'E=mc^2', 'sin(2x)', 'Volcanoes', 'Photosynthesis', '1984', 'a = b'])('leaves %s to a normal lesson', (topic) => {
  expect(solve(topic)).toBeNull()
})

test('derivatives agree with the numbers', () => {
  for (const f of ['x^3', 'x^2*sin(x)', 'exp(2*x)', 'ln(x)/x', 'sqrt(x^2+1)', '2^x', 'cos(x)^2', 'tan(x)', '1/(x+3)', 'atan(x)', 'x*exp(-x)']) {
    const d = derive(parse(f))
    const g = compile(f)
    for (const x of [0.4, 1.1, 1.4]) expect(evaluate(d, x), `${f} at ${x}`).toBeCloseTo((g(x + 1e-5) - g(x - 1e-5)) / 2e-5, 4)
  }
})
