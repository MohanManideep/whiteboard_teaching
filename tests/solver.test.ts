import { expect, test } from 'vitest'
import { compile, evaluate, parse } from '../src/lib/expr'
import { simplify } from '../src/lib/algebra'
import { integrate } from '../src/lib/calculus'
import { derive, looksLikeMaths, solve } from '../src/lib/teacher/solver'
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
  ['x^3 = 8', 'x = 2'],
  ['x^3 - 6x^2 + 11x - 6 = 0', 'x_3 = 3'],
  ['x + y = 5', 'y = -x + 5'],
  ['x + y = 5, x - y = 1', 'y = 2'],
  ['2x + 3y = 12 and x - y = 1', 'x = 3'],
  ['x + y = 2, 2x + 2y = 5', 'No solution'],
  ['sin(x) = 0.5', '30^'],
  ['3x + 5 = 3x + 2', 'No solution'],
  ['2(x+1) = 2x + 2', 'Every x works'],
  ['2/x = 4', 'x = \\\\frac{1}{2}'],
  ['x/(x-2) = 2/(x-2)', '2 is not allowed'],
  ['|x - 1| = 4', 'x = -3'],
  ['sqrt(x+1) = 3', 'x = 8'],
  ['2^x = 8', 'x = 3'],
  ['cos(x) = x', '0.739'],
  ['5 = 2x + 1', 'x = 2'],
  ['integral of x^2', '\\\\frac{x^{3}}{3} + C'],
  ['integrate x^2 from 0 to 3', '9 - 0 = 9'],
  ['derivative of x^x', 'ln x + 1'],
  ['10-4-3', '= 3'],
  ['√16', '= 4'],
  ['12 x 3', '= 36'],
  ['5 + 3 = ?', '= 8'],
  ['5!', '= 120'],
  ['1/0', 'Dividing by zero'],
  ['3 1/2 + 1/4', '\\\\frac{15}{4}'],
  ['1/3 + 1/6', '\\\\frac{1}{2}'],
  ['x/3 = 5', '\\\\frac{1}{3}x'],
  ['0.1 + 0.2', '= 0.3'],
  ['100 - 20%', '= 80'],
  ['log(100)', '= 2'],
  ['sin(30)', '\\\\frac{1}{2}'],
  ['what is 12 divided by 4', '= 3'],
  ['2x > 4', 'x > 2'],
  ['-2x + 1 <= 7', '\\\\ge -3'],
  ['x^2 < 9', '-3 < x < 3'],
  ['simplify 2x + 3x', '= 5x'],
  ['factor x^2 - 4', 'x - 2'],
  ['2x + 3', 'Slope 2'],
  ['sin^2(x)', 'sin x'],
])('works out %s', (topic, answer) => expect(board(topic)).toContain(answer))

test.each(['World War 2', '9/11', '1914-1918', 'E=mc^2', 'Volcanoes', 'Photosynthesis', '1984', 'a = b', '24/7', '2020-12-22', 'covid 19', 'a^2 + b^2 = c^2', 'F = ma'])('leaves %s to a normal lesson', (topic) => {
  expect(solve(topic)).toBeNull()
})

test('derivatives agree with the numbers', () => {
  for (const f of ['x^3', 'x^2*sin(x)', 'exp(2*x)', 'ln(x)/x', 'sqrt(x^2+1)', '2^x', 'cos(x)^2', 'tan(x)', '1/(x+3)', 'atan(x)', 'x*exp(-x)']) {
    const d = derive(parse(f))
    const g = compile(f)
    for (const x of [0.4, 1.1, 1.4]) expect(evaluate(d, x), `${f} at ${x}`).toBeCloseTo((g(x + 1e-5) - g(x - 1e-5)) / 2e-5, 4)
  }
})

test('integrals lead back to the function', () => {
  for (const f of ['x^3', '4*x^2 - 3*x + 1', 'sin(2*x)', '3*cos(x)', 'exp(x)/2', '2^x', '1/x', '1/(2*x+1)', 'sqrt(x)', '(2*x+1)^4', '1/x^2']) {
    const back = derive(simplify(integrate(parse(f))))
    for (const x of [0.4, 1.1, 2]) expect(evaluate(back, x), `${f} at ${x}`).toBeCloseTo(evaluate(parse(f), x), 6)
  }
})

test('every maths lesson has a quiz about its own problem', () => {
  for (const topic of ['2x + 3 = 7', 'x^2 = 9', 'plot 1/x', 'y = 2x + 3', 'derivative of x^3', '2 + 3 * 4', 'x + y = 5', '2x > 4', 'integral of x^2']) {
    expect(solve(topic)?.quiz?.questions.length, topic).toBeGreaterThanOrEqual(3)
  }
  const asks = (topic: string) => JSON.stringify(solve(topic)!.quiz!.questions)
  expect(asks('derivative of x^3')).not.toContain('derivative of $x^3$')
  expect(asks('x^2 - 9 = 0')).not.toContain('x^2 - 9 = 0')
  expect(asks('2 + 3 * 4')).not.toBe(asks('7 + 3 * 4'))
})

test('knows a maths problem it cannot do from an ordinary topic', () => {
  for (const topic of ['x^2 + y^2 = 25', 'integral of x*sin(x)']) expect([solve(topic), looksLikeMaths(topic)], topic).toEqual([null, true])
  for (const topic of ['World War 2', 'E=mc^2', 'covid 19', '9/11', 'Newton']) expect(looksLikeMaths(topic), topic).toBe(false)
})
