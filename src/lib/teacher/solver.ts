import { decimal, equals, exact, fraction, hasX, isDegrees, isNum, LEVEL, neatTree, noted, num, plotable, say, show, simplify, tex, useDecimals } from '../algebra'
import { derive, integrate, type Rule } from '../calculus'
import { evaluate, parse, type Node } from '../expr'
import type { Lesson } from '../schema'
import { board, formula, plot, point, title, write, type Check, type Line } from './beats'
import { equation, inequality, pairs, system, type Row, type Sign } from './equations'
import { asQuiz, choice, crossings, factorTex, lesson, neat, numberCheck, polynomial, polyNode, polyTex, practice, realRoots, sameTex, valueAt, without, Work } from './maths'

/** Works maths out step by step at the board. This file reads the problem; equations are in equations.ts. No AI involved. */

export { derive }

function derivativeLesson(input: string, f: Node): Lesson {
  const rules: Rule[] = []
  const d = simplify(derive(f, rules))
  const pieces = rules.filter((r) => !sameTex(tex(r.f), tex(f))).slice(0, 4)
  const whole = rules.find((r) => sameTex(tex(r.f), tex(f)))
  const range: [number, number] = [-4, 4]
  const slope = [1, 2, 0].find((x) => isFinite(evaluate(f, x)) && isFinite(evaluate(d, x)))
  const work: Line[] = [
    ['Here is our function.', title('Find the derivative')],
    ['Let me write it down first.', formula('f', `f(x) = ${tex(f)}`, 'black')],
  ]
  if (pieces.length) work.push(['It is easier piece by piece. Take the small pieces first.'])
  pieces.forEach((r, i) => work.push([r.say, formula(`p${i}`, `\\left(${tex(r.f)}\\right)' = ${tex(r.d)}`)]))
  work.push([whole ? whole.say : 'Now add the pieces up, and we have the derivative.', formula('d', `f'(x) = ${tex(d)}`, 'green')])
  const p = polynomial(d)
  if (p && !sameTex(polyTex(p, 'x'), tex(d))) work.push(['Multiplied out and tidied up, it looks like this.', formula('t', `f'(x) = ${polyTex(p, 'x')}`, 'green')], ['This is our answer.', point('t', 'circle')])
  else work.push(['This is our answer.', point('d', 'circle')])
  const first: Line[] = [
    ['Before we calculate, what are we looking for?', title('What is a derivative?')],
    ['The derivative tells you how steep a curve is at every point, like the slope of a hill under your feet.', write('n1', '- Derivative = steepness', 'blue')],
    ['Here is the curve of our function. Imagine walking along it from left to right.', plot('g', [plotable(f)], range)],
    ['Going uphill, the derivative is positive.', write('n2', '- Uphill: positive', 'green')],
    ['Going downhill, it is negative.', write('n3', '- Downhill: negative', 'red')],
    ['And on a flat spot, it is exactly zero. That is how people find highest and lowest points.', write('n4', '- Flat: zero')],
    ['Remember this one especially.', point('n4', 'circle')],
  ]
  const meaning: Line[] = [
    ["Let's look at both curves together.", title('What it tells us')],
    ['Blue is the function, and red is its derivative.', plot('g2', [plotable(f), plotable(d)], range)],
    ['Wherever blue goes up, red is above zero. Wherever blue goes down, red is below zero.', write('m1', '- Blue up: red above zero')],
  ]
  const checks: Check[] = []
  if (slope !== undefined) {
    const s = neat(evaluate(d, slope))
    meaning.push([`For example, at x equals ${slope} the slope is ${exact(s) ? '' : 'about '}${say(s)}.`, formula('m2', `f'(${slope}) ${equals(s)} ${show(s)}`)], ['So right there, a small step to the right changes the height by about that many times the step.', point('m2', 'underline')])
    checks.push(choice(`At $x = ${slope}$ the derivative of our function is ${exact(s) ? '' : 'about '}$${show(s)}$. What is the curve doing there?`, s > 0 ? ['Going up', 'Going down', 'Staying flat'] : s < 0 ? ['Going down', 'Going up', 'Staying flat'] : ['Staying flat for a moment', 'Going up', 'Going down'], 'A positive slope means uphill, a negative one downhill, and zero is flat.', input))
  }
  const power = practice.derivative(input, tex(f))
  const top = choice('What is the derivative at the very top of a smooth hill?', ['0', '1', 'It is undefined', 'As large as possible'], 'At the top the curve is flat for a moment, so its slope is zero.', input)
  checks.unshift(top, power)
  return lesson(input, [board('What is a derivative?', first, top), board('Find the derivative', work, power), board('What it tells us', meaning, checks[2])], asQuiz(checks, ['The derivative is the steepness of a curve.', `The answer is $f'(x) = ${p ? polyTex(p, 'x') : tex(d)}$.`, 'Where the derivative is zero, the curve is flat.']))
}

function integralLesson(input: string, f: Node, limits: [number, number] | null): Lesson {
  const rules: Rule[] = []
  const p = polynomial(f)
  const wide = p && !sameTex(polyTex(p, 'x'), tex(f)) ? polyNode(p) : null
  const F = simplify(integrate(wide ?? f, rules))
  const pieces = rules.filter((r) => !sameTex(tex(r.f), tex(wide ?? f))).slice(0, 4)
  const whole = rules.find((r) => sameTex(tex(r.f), tex(wide ?? f)))
  const idea = new Work('Before we calculate, what is an integral?', 'What is an integral?')
  idea.note('An integral adds up endlessly many tiny pieces. For a curve, that gives the area below it.', '- Integral = area under a curve', 'blue')
  idea.lines.push(['Here is the curve of our function. The area between it and the horizontal axis is what we measure.', plot('g', [plotable(f)], limits && limits[1] > limits[0] ? [limits[0] - 1, limits[1] + 1] : [-3, 3])])
  idea.note('It is also the derivative, done backwards. We look for a function whose steepness is our function.', '- Also: the derivative backwards', 'green')
  idea.mark('This second idea is how we calculate it.', 'circle')
  const work = new Work('Now let us work it out.', 'Work it out')
  work.tex('This curly sign means integral.', limits ? `\\int_{${show(limits[0])}}^{${show(limits[1])}} ${tex(f)} \\, dx` : `\\int ${tex(f)} \\, dx`, 'black')
  if (wide) work.tex('First multiply it out.', `\\int ${tex(wide)} \\, dx`)
  if (pieces.length) work.talk('Take it piece by piece.')
  for (const r of pieces) work.tex(r.say, `\\int ${tex(r.f)} \\, dx = ${tex(r.d)}`)
  work.tex(whole ? whole.say : 'Now put the pieces together.', limits ? `F(x) = ${tex(F)}` : `${tex(F)} + C`, 'green')
  let answer = `${tex(F)} + C`
  if (limits) {
    const [a, b] = limits.map((x) => neat(evaluate(F, x)))
    const area = neat(b - a)
    answer = show(area)
    work.tex(`Put in the upper end, ${say(limits[1])}.`, `F(${show(limits[1])}) ${equals(b)} ${show(b)}`)
    work.tex(`Then the lower end, ${say(limits[0])}.`, `F(${show(limits[0])}) ${equals(a)} ${show(a)}`)
    work.tex('Upper minus lower, and that is the value of the integral.', `${show(b)} - ${a < 0 ? `(${show(a)})` : show(a)} ${equals(area)} ${show(area)}`, 'green')
  } else work.talk('The C is any plain number. It is there because a plain number vanishes when you take the derivative.')
  work.mark('This is our answer.')
  const check = new Work('Checking an integral is easy: take the derivative, and you must get back to the start.', 'Check it')
  const back = simplify(derive(F))
  const tidy = polynomial(back)
  check.tex('Take the derivative of our answer.', `\\left(${tex(F)}\\right)' = ${tidy ? polyTex(tidy, 'x') : tex(back)}`)
  check.tex('And that is the function we started with.', `f(x) = ${tex(wide ?? f)}`, 'black')
  check.mark('It fits, so the integral is right.', 'tick', 'green')
  const why = choice('How can you check an integral?', ['Take its derivative', 'Double it', 'Integrate it again', 'Put in zero'], 'The derivative of the answer must be the function you started with.', input)
  const twin = practice.integral(input)
  const area = choice('What does the integral of a curve above zero measure?', ['The area below it', 'Its steepness', 'Its highest point', 'Its length'], 'It adds up endlessly many thin strips below the curve.', input)
  return lesson(input, [board('What is an integral?', idea.lines, area), board('Work it out', work.lines, twin), board('Check it', check.lines, why)], asQuiz([area, twin, why], ['An integral adds up tiny pieces, and measures an area.', `The answer is $${answer}$.`, 'Check by taking the derivative.']))
}

function graphLesson(input: string, f: Node): Lesson {
  const at = (x: number) => neat(evaluate(f, x))
  const y0 = at(0)
  const p = polynomial(f)
  const zeros = (p ? realRoots(p) : crossings((x) => evaluate(f, x), 5)).filter((x) => Math.abs(x) <= 5)
  const sample = [-2, -1, 1, 2].filter((x) => isFinite(at(x))).slice(-2)
  const lines: Line[] = [
    ["Let's draw this function and read what it tells us.", title('Draw the graph')],
    ['Here is the rule: you put in x, and it gives you a height.', formula('f', `y = ${tex(f)}`, 'black')],
    ...sample.map((x): Line => [`For example, put in ${say(x)}, and you get ${say(at(x))}.`, write(`s${x + 5}`, `x = ${x} gives y = ${noted(at(x))}`, 'blue')]),
    ['Do that for every x, join the dots, and this is the curve.', plot('g', [plotable(f)], [-5, 5])],
  ]
  const read: Line[] = [['Now let us read the graph, like a map.', title('Read the graph')], ['Here it is again.', plot('g', [plotable(f)], [-5, 5])]]
  if (isFinite(y0)) read.push([`At x equals zero the height is ${say(y0)}. That is where it crosses the vertical axis.`, write('y0', `- Start: y = ${noted(y0)} at x = 0`, 'green')])
  else read.push(['At x equals zero there is no value at all, so the curve never touches the vertical axis.', write('y0', '- No value at x = 0', 'green')])
  read.push(
    zeros.length
      ? [`It is at height zero ${zeros.length === 1 ? 'once' : `${zeros.length} times`} in this window.`, write('z', `- Zero at x = ${zeros.slice(0, 3).map(noted).join(', ')}${zeros.length > 3 ? '...' : ''}`, 'red')]
      : ['It never reaches height zero in this window.', write('z', '- Never zero here', 'red')],
  )
  const checks: Check[] = []
  if (sample.length) {
    const x = sample[sample.length - 1]
    checks.push(numberCheck(`For $y = ${tex(f)}$, what is y when $x = ${x}$?`, at(x), [-at(x), x, at(-x), at(x) + 2], `Put ${say(x)} in place of x and work it out. You get ${say(at(x))}.`, input))
  }
  if (p?.length === 2) {
    const up = p[1] > 0
    read.push([`It is a straight line. The number in front of x is its steepness: one step to the right goes ${up ? 'up' : 'down'} by ${say(Math.abs(p[1]))}.`, write('k', `- Slope ${noted(p[1])}`, 'blue')])
    checks.push(choice('How does this line run from left to right?', up ? ['Upwards', 'Downwards', 'Flat'] : ['Downwards', 'Upwards', 'Flat'], `The number in front of x is ${up ? 'positive, so it goes up' : 'negative, so it goes down'}.`, input))
  }
  if (p?.length === 3) {
    const x = neat(-p[1] / (2 * p[2]))
    const low = p[2] > 0
    read.push([`It is a parabola. Its ${low ? 'lowest' : 'highest'} point is at x equals ${say(x)}, with height ${say(at(x))}.`, write('k', `- ${low ? 'Lowest' : 'Highest'} point: (${noted(x)}, ${noted(at(x))})`, 'blue')])
    checks.push(choice('Which way does this parabola open?', low ? ['Upwards, like a cup', 'Downwards, like a hill', 'To the side'] : ['Downwards, like a hill', 'Upwards, like a cup', 'To the side'], `The number in front of x squared is ${low ? 'positive' : 'negative'}.`, input))
  }
  read.push(['Those are the things to look for first in any graph.', point('z', 'underline')])
  if (isFinite(y0)) checks.push(numberCheck('At which height does our curve cross the vertical axis?', y0, [-y0, y0 + 1, y0 - 2, ...zeros], `On the vertical axis x is zero, and there y is ${say(y0)}.`, `${input}y`))
  const n = Math.min(zeros.length, 3)
  const amounts = ['Never', 'Once', 'Twice', 'Three times or more']
  checks.push(choice('Between $x = -5$ and $x = 5$, how often does our curve touch or cross height zero?', [amounts[n], ...amounts.filter((_, i) => i !== n)], zeros.length ? `Height zero is the horizontal axis. Look at x = ${zeros.slice(0, 3).map(noted).join(', ')}.` : 'It stays away from the horizontal axis here.', input))
  if (checks.length < 3) checks.push(choice('What does the horizontal axis show?', ['The number you put in', 'The height you get out', 'The steepness', 'The area'], 'You choose x along the horizontal axis, and the curve gives the height.', input))
  return lesson(input, [board('Draw the graph', lines, checks[0]), board('Read the graph', read, checks[checks.length - 1])], asQuiz(checks, [`The function is $y = ${tex(f)}$.`, 'Look first at where a graph crosses the two axes.']))
}

/** "simplify 2x + 3x", "expand (x+1)^2", "factor x^2 - 4" */
function tidyLesson(input: string, f: Node, p: number[], factor: boolean): Lesson {
  const plain = polyTex(p, 'x')
  const test = 2
  const value = neat(evaluate(f, test))
  if (!factor) {
    const work = new Work('Let us write this in its shortest form.', 'Simplify')
    work.tex('Here is what we have.', tex(f), 'black')
    const spread = /\(/.test(tex(f))
    if (spread) work.talk('Multiply out the brackets first: everything inside gets multiplied.')
    work.talk('Then collect what belongs together. You can add x terms to x terms, and numbers to numbers, but never mix them. Think of apples and pears.')
    work.tex('And this is the short form.', `= ${plain}`, 'green')
    work.mark('That is our answer.')
    work.talk(`Quick check: put in ${test} for x. Both forms give ${say(value)}.`)
    const mix = choice('Which of these can be added together?', ['$2x$ and $3x$', '$2x$ and $3$', '$2x$ and $3x^2$', '$x^2$ and $5$'], 'Only terms with the same power of x belong together.', input)
    const same = numberCheck(`Put $x = ${test}$ into our expression. What do you get?`, value, [value + test, -value, value * 2], 'The short form and the long form give the same value.', input)
    const see = graphLesson(input, polyNode(p)).pages[1]
    return lesson(input, [board('Simplify', work.lines, mix), ...(p.length > 1 ? [see] : [])], asQuiz([mix, same, practice.linear(input)], [`The short form is $${plain}$.`, 'Collect terms with the same power of x.']))
  }
  const roots = realRoots(p).filter(exact)
  let rest = p
  const parts: string[] = []
  for (const x of roots)
    while (rest.length > 1 && Math.abs(valueAt(rest, x)) < 1e-6 * Math.max(...rest.map(Math.abs))) {
      rest = without(rest, x)
      parts.push(factorTex(x, 'x'))
    }
  const front = rest.length === 1 ? (rest[0] === 1 ? '' : rest[0] === -1 ? '-' : `${show(rest[0])} `) : ''
  const tail = rest.length > 1 ? ` \\left(${polyTex(rest, 'x')}\\right)` : ''
  const answer = `${front}${parts.join(' ')}${tail}`
  const work = new Work('Factoring means writing a sum as a product. It is multiplying out, done backwards.', 'Factor it')
  work.tex('Here is what we have.', plain, 'black')
  if (p.length === 3 && p[2] === 1 && roots.length === 2) {
    const [u, w] = roots.map((x) => -x)
    if (!p[1]) work.talk(`This is a square minus a square. The pattern is always the same: one bracket with minus, one with plus.`)
    else if (!p[0]) work.talk('Both terms contain x, so take one x out in front.')
    else work.note(`We look for two numbers that add up to ${say(p[1])} and multiply to ${say(p[0])}. They are ${say(u)} and ${say(w)}.`, `- Sum ${noted(p[1])}, product ${noted(p[0])}`, 'blue')
  } else if (parts.length) work.talk(`Look for numbers that make it zero. ${roots.map((x) => say(x)).join(', ')} ${roots.length > 1 ? 'do' : 'does'}, and each one gives a bracket.`)
  if (!parts.length) work.note('No simple number makes this zero, so it does not split into simple pieces.', 'Cannot be split further', 'red')
  else work.tex('And here is the product.', `= ${answer}`, 'green')
  work.mark('That is our answer.')
  work.talk('To check it, multiply the brackets out again. You must get back to the start.')
  const what = choice('What does factoring do?', ['Writes a sum as a product', 'Writes a product as a sum', 'Finds the largest value', 'Removes x'], 'It is multiplying out, done backwards.', input)
  const twin = choice('Your turn. Which is $x^2 - 25$ as a product?', ['$(x - 5)(x + 5)$', '$(x - 5)^2$', '$(x + 5)^2$', '$x(x - 25)$'], 'A square minus a square: one bracket with minus, one with plus.', input)
  const use = choice('A product of two brackets is zero. What do you know?', ['One of the brackets is zero', 'Both brackets are equal', 'Both are positive', 'Nothing at all'], 'That is why factoring helps to solve equations.', input)
  return lesson(input, [board('Factor it', work.lines, what)], asQuiz([what, twin, use], [parts.length ? `As a product: $${answer}$.` : 'It cannot be split into simple factors.', 'Factoring is multiplying out, backwards.']))
}

const NAMES = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by', '^': 'to the power' } as const
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

/** Works a sum out one operation at a time, in the right order. */
function sumLesson(name: string, start: Node): Lesson | null {
  const tree = neatTree(start)
  const work = new Work("Let's work this out one step at a time.", 'Step by step')
  work.tex('Here is the sum.', tex(start), 'black')
  const first = work.last
  if (tex(start).includes('^\\circ')) work.talk('The little circle means that the angle is in degrees.')
  const steps: { say: string; tex?: string }[] = []
  let broken = ''
  let withFractions = false
  const words: Record<string, (a: string, v: string) => string> = {
    sqrt: (a, v) => `The square root of ${a} is ${v}.`,
    abs: (a, v) => `The bars mean the size of ${a}, which is ${v}.`,
    '!': (a, v) => `The exclamation mark means: multiply all whole numbers from 1 up to ${a}. That is ${v}.`,
    log: (a, v) => `Ten to which power gives ${a}? That is ${v}.`,
    ln: (a, v) => `The natural logarithm of ${a} is ${v}.`,
    sin: (_, v) => `The sine of this angle is ${v}.`,
    cos: (_, v) => `The cosine of this angle is ${v}.`,
    tan: (_, v) => `The tangent of this angle is ${v}.`,
  }
  /** Brackets first, then functions, powers, times and divide; plus and minus last. */
  const depth = (m: Node): number => {
    if (m.k === 'call') return 5
    if (m.k === 'neg') return depth(m.a)
    if (m.k !== 'bin') return 0
    const inner = [m.a, m.b].filter((k) => k.k === 'bin' && LEVEL[k.op] < Math.min(3, LEVEL[m.op]) && (m.op !== '/' || k.op !== '*'))
    return inner.length ? 6 : m.op === '^' ? 4 : m.op === '+' || m.op === '-' ? 1 : 2
  }
  const reduce = (n: Node): Node | null => {
    if (n.k === 'neg') {
      if (isNum(n.a)) return null
      const a = reduce(n.a)
      return a && (isNum(a) ? num(-a.v) : { k: 'neg', a })
    }
    if (n.k === 'call') {
      const inner = isDegrees(n.a) ? null : reduce(n.a)
      if (inner) return { ...n, a: inner }
      const [a, v] = [neat(evaluate(n.a, 0)), neat(evaluate(n, 0))]
      if (!isFinite(v)) {
        broken = n.fn === 'sqrt' ? `No real number times itself gives ${say(a)}, because a square is never negative.` : `This has no value for ${say(a)}.`
        return null
      }
      steps.push({ say: (words[n.fn] ?? ((_, x) => `That is ${x}.`))(say(a), `${exact(v) ? '' : 'about '}${say(v)}`) })
      return num(v)
    }
    if (n.k !== 'bin') return null
    const kids = [n.a, n.b].map((m, i) => ({ i, m })).filter((k) => k.m.k === 'bin' || k.m.k === 'neg' || k.m.k === 'call')
    kids.sort((a, b) => depth(b.m) - depth(a.m) || a.i - b.i)
    for (const { i, m } of kids) {
      const r = reduce(m)
      if (r) return i ? { ...n, b: r } : { ...n, a: r }
      if (broken) return null
    }
    const [a, b] = [neat(evaluate(n.a, 0)), neat(evaluate(n.b, 0))]
    if (n.op === '/' && b === 0) {
      broken = `Dividing by zero is not possible. Ask: zero times what gives ${say(a)}? ${a ? 'Nothing does' : 'Any number does, so there is no single answer'}.`
      return null
    }
    const v = neat(evaluate(n, 0))
    if (!isFinite(v)) {
      broken = 'This has no value among the real numbers.'
      return null
    }
    const [fa, fb] = [fraction(a), fraction(b)]
    const parts = fa && fb && (fa[1] > 1 || fb[1] > 1) && show(a).includes('frac') !== show(b).includes('frac') ? true : show(a).includes('frac') && show(b).includes('frac')
    if (parts && fa && fb && (n.op === '+' || n.op === '-')) {
      withFractions = true
      const bottom = (fa[1] * fb[1]) / gcd(fa[1], fb[1])
      if (fa[1] !== fb[1]) {
        const [ta, tb] = [(fa[0] * bottom) / fa[1], (fb[0] * bottom) / fb[1]]
        steps.push({ say: `To ${n.op === '+' ? 'add' : 'subtract'} fractions, both need the same bottom number. Here that is ${bottom}.`, tex: `\\frac{${ta}}{${bottom}} ${n.op} \\frac{${tb}}{${bottom}}` })
      }
      steps.push({ say: `Now ${n.op === '+' ? 'add' : 'subtract'} the tops, and shorten if you can. That gives ${say(v)}.` })
    } else if (parts && fa && fb && n.op === '*') {
      withFractions = true
      steps.push({ say: `Multiply top with top and bottom with bottom, then shorten. That gives ${say(v)}.` })
    } else if (parts && fa && fb && n.op === '/') {
      withFractions = true
      steps.push({ say: `To divide by a fraction, turn it upside down and multiply. That gives ${say(v)}.` })
    } else {
      const quotient = n.op === '/' && !Number.isInteger(v) && show(v).includes('frac')
      steps.push({ say: quotient ? `${say(a)} divided by ${say(b)} does not come out even, so we keep it as the fraction ${say(v)}.` : `${say(a)} ${n.op === '^' && b === 2 ? 'squared' : n.op === '^' && b === 3 ? 'cubed' : `${NAMES[n.op]} ${say(b)}`} is ${exact(v) || /^about/.test(say(v)) ? '' : 'about '}${say(v)}.` })
    }
    return num(v)
  }
  let now: Node = tree
  let rounded = false
  for (let i = 0; i < 12; i++) {
    const before = steps.length
    const next = reduce(now)
    if (!next) break
    rounded ||= !exact(evaluate(next, 0))
    now = next
    const step = steps[steps.length - 1]
    if (steps.length > before) step.tex = `${rounded ? '\\approx' : '='} ${tex(now)}`
  }
  const total = neat(evaluate(tree, 0))
  if (!broken && !isFinite(total)) broken = 'The result is far too large to write down.'
  if (!steps.length && !broken) {
    if (!fraction(total) || fraction(total)![1] === 1) return null
    steps.push({ say: 'This fraction is already as short as it gets. To see how large it is, divide the top by the bottom.', tex: `${Number(decimal(total)) === total ? '=' : '\\approx'} ${decimal(total)}` })
  }
  if (steps.length > 1) work.mark('The order matters: brackets first, then powers, then times and divide, and plus and minus last.', 'underline', 'red', first)
  steps.slice(0, 8).forEach((s) => work.tex(s.say, s.tex?.startsWith('\\frac') ? `= ${s.tex}` : (s.tex ?? '')))
  if (steps.length > 8 && !broken) work.tex('And so on, until one number is left.', `= ${show(total)}`)
  if (broken) {
    work.note(broken, 'No answer exists', 'red')
    work.mark('So the honest answer is: this cannot be done.', 'circle')
    if (/zero/.test(broken)) work.talk('Compare: 6 divided by 2 is 3, because 2 times 3 is 6. With zero, that check can never work.')
  } else {
    work.mark('And that is the answer.', 'circle', 'green')
    if (show(total).includes('frac') && !steps[steps.length - 1].tex?.includes(decimal(total))) work.tex('As a decimal number, it looks like this.', `${show(total)} ${Number(decimal(total)) === total ? '=' : '\\approx'} ${decimal(total)}`, 'black')
  }
  const order = withFractions ? practice.fractions(name) : practice.sum(name)
  const rule = choice('Which comes first when you work out a sum?', ['Brackets', 'Plus and minus', 'Times and divide', 'Whatever is on the left'], 'Brackets, then powers, then times and divide, then plus and minus.', name)
  const own = broken
    ? choice('Why can we not divide by zero?', ['No number times zero gives the top', 'Zero is too small to see', 'The answer is always zero', 'The answer is always one'], 'Division asks: the bottom times what gives the top? With zero there is no such number.', name)
    : numberCheck('What is the answer of our sum?', total, [total + 2, total - 1, total * 2, -total], `Step by step we reached ${say(total)}.`, `${name}own`)
  return lesson(name, [board('Step by step', work.lines, order)], asQuiz([own, order, rule], ['Brackets, then powers, then times and divide, then plus and minus.', broken || `The answer is $${equals(total) === '=' ? '' : '\\approx '}${show(total)}$.`]))
}

const FUNCTION_NAMES = /sqrt|arcsin|arccos|arctan|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|ln|log|exp|abs|floor|ceil|pi/gi

/** Everyday ways to write maths, as one form the reader understands. */
function tidyInput(topic: string): string {
  return topic
    .trim()
    .replace(/[?.\s]+$/, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/≤|=</g, '<=')
    .replace(/≥/g, '>=')
    .replace(/π/g, 'pi')
    .replace(/½/g, '(1/2)')
    .replace(/¼/g, '(1/4)')
    .replace(/¾/g, '(3/4)')
    .replace(/\barc(sin|cos|tan)/gi, 'a$1')
    .replace(/(?<![\d./])(\d+)\s+(\d+)\/(\d+)/g, '($1+$2/$3)')
    .replace(/(\d+\s*\/\s*\d+)\s+of\s+(?=\d)/gi, '$1*')
    .replace(/\bhalf of\s+(?=\d)/gi, '1/2*')
    .replace(/(\d+\/\d+)\s*([*/])\s+(\d+\/\d+)/g, '($1)$2($3)')
    .replace(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+/gi, '$1/100*')
    .replace(/(\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)\s*(?:%|percent)(?!\w)/gi, '$1$2$1*$3/100')
    .replace(/(?:the\s+)?square root of\s+(\d+(?:\.\d+)?|x|\([^)]*\))/gi, 'sqrt($1)')
    .replace(/(?:the\s+)?cube root of\s+(\d+(?:\.\d+)?|\([^)]*\))/gi, '($1)^(1/3)')
    .replace(/√\s*(\d+(?:\.\d+)?|[a-z]|\([^)]*\))/gi, 'sqrt($1)')
    .replace(/(?<=[\d)x])\s+(?:multiplied by|times)\s+(?=[\d(x-])/gi, '*')
    .replace(/(?<=[\d)x])\s+(?:divided by|over)\s+(?=[\d(x-])/gi, '/')
    .replace(/(?<=[\d)x])\s+plus\s+(?=[\d(x-])/gi, '+')
    .replace(/(?<=[\d)x])\s+minus\s+(?=[\d(x-])/gi, '-')
    .replace(/(?<=[\d)x])\s+(?:to the power of|to the power)\s+(?=[\d(x-])/gi, '^')
    .replace(/(?<=[\d)x])\s+squared\b/gi, '^2')
    .replace(/(?<=[\d)x])\s+cubed\b/gi, '^3')
    .replace(/(?<=[\d)a-z])\s+(?:equals|is equal to)\s+(?=[\d(a-z-])/gi, '=')
    .replace(/(\d)\s*x\s*(?=\d)/gi, '$1*')
    .replace(/(\d+(?:\.\d+)?)\s*(?:°|degrees?\b)/gi, '($1*pi/180)')
    .replace(/\s*=\s*$/, '')
    .trim()
}

/** The single letters used as unknowns. */
const lettersOf = (s: string) => [...new Set(s.replace(FUNCTION_NAMES, ' ').match(/[a-z]/gi) ?? [])]

/** Reads a straight-line equation in two letters by trying numbers. */
function row(text: string, [u, w]: string[]): Row | null {
  const sides = text.split('=')
  if (sides.length !== 2 || sides.some((x) => !x.trim())) return null
  const at = (a: number, b: number) => {
    const [l, r] = sides.map((x) => evaluate(parse(x.replaceAll(u, `(${a})`).replaceAll(w, `(${b})`)), 0))
    return l - r
  }
  const c = at(0, 0)
  const [a, b] = [neat(at(1, 0) - c), neat(at(0, 1) - c)]
  const straight = [[2, 3], [-1.5, 4], [3, -2]].every(([x, y]) => Math.abs(at(x, y) - (a * x + b * y + c)) < 1e-9)
  return straight && isFinite(a + b + c) ? { a, b, c: neat(-c), text } : null
}

/** A worked lesson when the topic is a maths problem; null when it is anything else. */
export function solve(topic: string): Lesson | null {
  let s = tidyInput(topic)
  useDecimals(/\d\.\d/.test(topic))
  try {
    const d = s.match(/^(?:(?:find|what is|calculate|compute)\s+)?(?:the\s+)?(?:derivative of|differentiate|derive|d\/dx(?:\s+of)?)\s+(.+)$/i)
    if (d) return hasX(parse(d[1])) || /^[\d\s.()+*/^-]+$/.test(d[1]) ? derivativeLesson(`Derivative of ${d[1]}`, parse(d[1])) : null
    const i = s.match(/^(?:(?:find|what is|calculate|compute)\s+)?(?:the\s+)?(?:(?:indefinite\s+|definite\s+)?integral of|integrate|antiderivative of|∫)\s*(.+?)(?:\s*dx)?(?:\s+from\s+(\S+)\s+to\s+(\S+?))?$/i)
    if (i) {
      const limits: [number, number] | null = i[2] ? [evaluate(parse(i[2]), 0), evaluate(parse(i[3]), 0)] : null
      return integralLesson(`Integral of ${i[1]}${i[2] ? ` from ${i[2]} to ${i[3]}` : ''}`, parse(i[1]), limits)
    }
    const g = s.match(/^(?:plot|graph|draw|sketch)\s+(?:the\s+)?(?:graph\s+of\s+|function\s+)?((?:y\s*=|f\(x\)\s*=)?.*x.*)$/i) ?? s.match(/^((?:y|f\(x\))\s*=.*x.*)$/i)
    if (g) {
      const f = parse(g[1])
      return hasX(f) ? graphLesson(`Graph of ${g[1]}`, f) : null
    }
    const t = s.match(/^(simplify|expand|multiply out|factor|factorise|factorize)\s+(.+)$/i)
    if (t) {
      const f = parse(t[2])
      const p = polynomial(f)
      if (p && hasX(f)) return tidyLesson(`${t[1][0].toUpperCase()}${t[1].slice(1).toLowerCase()} ${t[2]}`, f, p, /^factor/i.test(t[1]) && p.length > 2)
      s = t[2]
    }
    const asked = /^(?:please\s+)?(?:calculate|compute|evaluate|work out|how much is|simplify)\b/i.test(tidyInput(topic))
    s = s.replace(/^(?:please\s+)?(?:solve|calculate|compute|evaluate|work out|what is|what's|how much is|find\s+[a-z](?: if| when| in)?(?=\s))\s*:?\s+(?:the\s+(?:equations?|system)\s*:?\s+)?(?:for\s+[a-z]\s*:?\s+)?/i, '')
    const letters = lettersOf(s)

    const parts = s.split(/\s*(?:,|;|\n|\band\b)\s*/i).filter(Boolean)
    if (parts.length === 2 && parts.every((x) => x.includes('='))) {
      const names = lettersOf(parts.join(' ')).sort()
      if (names.length !== 2) return null
      const rows = parts.map((x) => row(x, names))
      return rows[0] && rows[1] ? system(parts.join(', '), rows[0], rows[1], names as [string, string]) : null
    }

    const order = s.match(/^([^<>=]+)(<=|>=|<|>)([^<>=]+)$/)
    if (order) {
      if (letters.length !== 1 || !/\d/.test(s)) return null
      const [l, r] = [order[1], order[3]].map((x) => parse(x.replaceAll(letters[0], 'x')))
      return inequality(s, l, r, order[2] as Sign, letters[0])
    }

    const sides = s.split('=')
    if (sides.length === 2 && sides.every((x) => x.trim())) {
      if (letters.length === 2 && /\d/.test(s)) {
        const names = [...letters].sort() as [string, string]
        const one = row(s, names)
        return one && one.a && one.b ? pairs(s, one, names) : null
      }
      if (!letters.length) return sumOf(sides[0], sides[0], asked)
      if (letters.length !== 1) return null
      // Any single letter may be the unknown.
      const v = letters[0]
      const [l, r] = sides.map((x) => parse(v.toLowerCase() === 'x' ? x : x.replace(new RegExp(`${FUNCTION_NAMES.source}|${v}`, 'g'), (m) => (m === v ? 'x' : m))))
      return equation(s, l, r, v)
    }
    if (letters.length === 1 && letters[0].toLowerCase() === 'x' && /[\d(|]/.test(s) && /^[\da-z\s.+\-*/^()|!]+$/i.test(s)) {
      const f = parse(s)
      return hasX(f) ? graphLesson(`Graph of ${s}`, f) : null
    }
    return sumOf(s, topic.trim().replace(/^(?:what is|what's|how much is|calculate|compute|evaluate|work out|simplify)\s+/i, '').replace(/[\s?=.]+$/, ''), asked)
  } catch {
    return null
  }
}

/** A plain sum. "9/11", "1914-1918" and dates are topics, not sums. */
function sumOf(s: string, name: string, asked: boolean): Lesson | null {
  const bare = s.replace(FUNCTION_NAMES, '')
  if (!/\d/.test(s) || !/^[\d\s.+\-*/^()!|]+$/.test(bare)) return null
  if (!/\d\s*[+\-*/^]\s*[\d(a-z|-]/i.test(s) && !/[)|]\s*[+\-*/^]/.test(s) && !/\d!|\|/.test(s) && bare === s) return null
  if (!asked && (/^(?:9\/11|7\/7|24\/7|50\/50)$/.test(s) || /^\d{4}\s*[-/]\s*\d{2,4}$/.test(s) || /\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}[-/]\d{1,2}[-/]\d{4}\b/.test(s))) return null
  // "sin(30)" almost always means 30 degrees.
  return sumLesson(name, parse(s.replace(/\b(sin|cos|tan)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?(?!\s*\*?\s*pi|\d)/gi, '$1($2*pi/180)')))
}

/** True when the topic is clearly a maths problem, even one this solver cannot do. */
export function looksLikeMaths(topic: string): boolean {
  const whole = tidyInput(topic)
  const s = whole.replace(/^(?:please\s+)?(?:solve|calculate|compute|evaluate|work out|what is|simplify|expand|factor(?:ise|ize)?|find\s+[a-z]\b|(?:the\s+)?(?:derivative|integral) of|differentiate|integrate|plot|graph|draw|sketch)\s+/i, '')
  const bare = s.replace(FUNCTION_NAMES, ' ')
  if (/[a-z]{2,}/i.test(bare.replace(/\b(?:and|dx)\b/gi, ' ')) || lettersOf(s).length > 2) return false
  if (/^(?:the\s+)?(?:derivative|integral) of|^(?:differentiate|integrate)\b/i.test(whole) && s !== whole && lettersOf(s).length) return true
  return /\d/.test(s) && (/[=^<>|∫]|\d!/.test(s) || bare !== s)
}
