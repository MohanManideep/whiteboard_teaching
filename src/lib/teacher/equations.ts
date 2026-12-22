import { bin, decimal, equals, exact, hasX, noted, num, plotable, say, show, simplify, tex } from '../algebra'
import { evaluate, type Node } from '../expr'
import type { Lesson } from '../schema'
import { board, draw, formula, plot, point, title, write, type Line } from './beats'
import { answerTex, asQuiz, choice, crossings, factorTex, lesson, neat, numberCheck, polynomial, polyTex, practice, rational, realRoots, sameTex, times, valueAt, without, Work } from './maths'

/** Equations and inequalities, solved step by step at the board. */

const ways = (n: number) => (n === 0 ? 'No real solution' : n === 1 ? 'Exactly one' : n === 2 ? 'Two' : n === 3 ? 'Three' : 'More than three')
const countCheck = (n: number, why: string, seed: string) => {
  const right = ways(n)
  return choice('How many real solutions does our equation have?', [right, ...['No real solution', 'Exactly one', 'Two', 'Three'].filter((o) => o !== right)], why, seed)
}

/** Puts each answer back into the equation. */
function checkLines(left: Node, right: Node, roots: number[], v: string): Line[] {
  const work = new Work('A good habit: always check an answer by putting it back in.', 'Check it')
  for (const x of roots.slice(0, 3)) {
    const [a, b] = [evaluate(left, x), evaluate(right, x)]
    const mark = (n: number) => (exact(x) ? equals(n) : '\\approx')
    const into = `\\left(${show(x)}\\right)`
    work.tex(`Put ${say(x)} in place of ${v} on the left.`, `${tex(left, into)} ${mark(a)} ${show(neat(a))}`)
    if (hasX(right)) work.tex('Now do the same on the right side.', `${tex(right, into)} ${mark(b)} ${show(neat(b))}`)
    else work.talk(`The right side is ${say(b)}.`)
    work.mark(exact(x) ? 'Both sides give the same number, so it is right.' : 'Both sides agree, apart from the rounding.', 'tick', 'green')
  }
  return work.lines
}

/** Both sides as curves: the answers are where they meet. */
function graphLines(left: Node, right: Node, roots: number[], v: string): Line[] {
  const [low, high] = roots.length ? [Math.min(...roots), Math.max(...roots)] : [0, 0]
  const reach = Math.max(2.5, (high - low) * 0.7)
  return [
    ['Now let me show you the same thing as a picture.', title('See it on the graph')],
    ['Each side of the equation is a curve. Blue is the left side, and red is the right side.', plot('g', [plotable(left), plotable(right)], [Number((low - reach).toFixed(2)), Number((high + reach).toFixed(2))])],
    roots.length
      ? [`They meet ${roots.length === 1 ? 'once' : roots.length === 2 ? 'twice' : `${roots.length} times`}. Each meeting point is an answer.`, write('n1', `- Meet at ${v} = ${roots.slice(0, 4).map(noted).join(', ')}`, 'red')]
      : ['They never meet. That is why there is no answer.', write('n1', '- They never meet', 'red')],
    ['So solving an equation means finding where its two sides are equal.', write('n2', '- Solution = where the sides are equal')],
    ['Keep that picture in your head.', point('n2', 'highlight')],
  ]
}

export function linear(input: string, left: Node, right: Node, l: number[], r: number[], v: string): Lesson {
  const [b1, a1 = 0] = l
  const [b2, a2 = 0] = r
  const a = a1 - a2
  const c = b2 - b1
  const x = neat(c / a)
  const work = new Work(`Let's solve this equation together. We want ${v} all alone on one side.`, `Solve for ${v}`)
  work.tex('Here is what we start with.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  work.mark('Think of the equals sign as a balance. Whatever we do on one side, we must also do on the other.')
  const wasSimple = sameTex(tex(left, v), polyTex(l, v)) && sameTex(tex(right, v), polyTex(r, v))
  if (!wasSimple) work.tex('First tidy up each side: multiply out and collect what belongs together.', `${polyTex(l, v)} = ${polyTex(r, v)}`)
  if (!a1 && !b2 && a2 === 1) work.tex(`The ${v} is already alone, only on the right. An equation reads the same both ways, so turn it around.`, `${v} = ${show(b1)}`)
  else if (!a1) {
    // "5 = 2x + 1": turn it around rather than drag everything across.
    work.tex(`The ${v} is on the right. An equation reads the same both ways, so turn it around.`, `${polyTex(r, v)} = ${show(b1)}`)
    if (b2) work.tex(`Now move the plain number: ${b2 > 0 ? 'subtract' : 'add'} ${say(Math.abs(b2))} on both sides.`, `${polyTex([0, a2], v)} = ${show(b1 - b2)}`)
    if (a2 !== 1) work.tex(a2 === -1 ? 'Flip the sign on both sides.' : `Divide both sides by ${say(a2)}, and ${v} is free.`, answerTex(v, x))
  } else {
    if (a2) work.tex(`Bring every ${v} to the left: ${a2 > 0 ? 'subtract' : 'add'} ${Math.abs(a2) === 1 ? '' : `${say(Math.abs(a2))} `}${v} on both sides.`, `${polyTex([b1, a], v)} = ${show(b2)}`)
    if (b1) work.tex(`Now move the plain number: ${b1 > 0 ? 'subtract' : 'add'} ${say(Math.abs(b1))} on both sides.`, `${polyTex([0, a], v)} = ${show(c)}`)
    const flip = Math.abs(a) < 1 && Number.isInteger(neat(1 / a))
    if (a !== 1) work.tex(a === -1 ? 'Flip the sign on both sides.' : flip ? `Multiply both sides by ${say(neat(1 / a))}, and ${v} is free.` : `Divide both sides by ${say(a)}, and ${v} is free.`, answerTex(v, x))
  }
  work.mark('And that is our answer. Let me box it in.', 'circle', 'green')
  const recipe: Line[] = [
    ['The recipe to remember is this.', write('r1', `- Collect the ${v} terms on one side`)],
    ['Then get the plain numbers out of the way.', write('r2', '- Move the numbers to the other')],
    ['Three small moves, and any equation like this one opens up.', write('r3', `- Divide by the number before ${v}`)],
  ]
  const own = numberCheck(`What is ${v} in our equation?`, x, [-x, x + 1, x - 1, x * 2], `We found ${v} equals ${say(x)}, and checked it.`, input)
  const why = choice('Why may we subtract the same number on both sides?', ['The balance stays equal', 'It makes the numbers bigger', 'Only the left side changes', `It removes ${v}`], 'Equal things stay equal when you do the same to both.')
  const twin = practice.linear(input)
  return lesson(
    `Solve ${input}`,
    [board(`Solve for ${v}`, work.lines, why), board('Check it', [...checkLines(left, right, [x], v), ...recipe], twin)],
    asQuiz([own, why, twin], ['Do the same thing on both sides of the equals sign.', `The solution is $${answerTex(v, x)}$.`, 'Check by putting the answer back in.']),
  )
}

/** "3x + 5 = 3x + 2" has no answer, and "2x = 2x" is true for every number. */
export function noUnknown(input: string, left: Node, right: Node, l: number[], r: number[], v: string): Lesson {
  const always = Math.abs(l[0] - r[0]) < 1e-9
  const rest = l.slice(1).some((c) => c)
  const work = new Work(`Let's solve this equation together, and watch what happens to the ${v}.`, `Solve for ${v}`)
  work.tex('Here is what we start with.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  if (!sameTex(tex(left, v), polyTex(l, v)) || !sameTex(tex(right, v), polyTex(r, v))) work.tex('First tidy up each side.', `${polyTex(l, v)} = ${polyTex(r, v)}`)
  if (rest) work.tex(`Both sides have the same ${v} part. Take it away on both sides, and ${v} is gone.`, `${show(l[0])} = ${show(r[0])}`, always ? 'green' : 'red')
  if (always) {
    work.talk(`What is left is true, whatever ${v} is.`)
    work.note(`So every number is a solution. Try any ${v} you like, it always works.`, `Every ${v} works`, 'green')
  } else {
    work.talk(`But ${say(l[0])} is never equal to ${say(r[0])}.`)
    work.note(`So no ${v} can make this true. There is no solution, and that is a perfectly good answer.`, 'No solution', 'red')
  }
  work.mark('Remember what this looks like.', 'circle')
  const [a, b] = [2, 3].map((x) => evaluate(left, x))
  const look = new Work('Let us test it with two numbers.', 'Test it')
  look.tex(`With ${v} equal to 2, the left side is ${say(a)} and the right side is ${say(evaluate(right, 2))}.`, `${v} = 2:\\quad ${show(a)} ${always ? '=' : '\\ne'} ${show(evaluate(right, 2))}`)
  look.tex(`With ${v} equal to 3, they are ${say(b)} and ${say(evaluate(right, 3))}.`, `${v} = 3:\\quad ${show(b)} ${always ? '=' : '\\ne'} ${show(evaluate(right, 3))}`)
  look.note(always ? 'The two sides are the same thing, written in two ways.' : 'The gap between the two sides never changes, so they never meet.', always ? '- Same thing, written twice' : '- The gap never closes')
  look.mark('That is the whole idea.', 'underline')
  const what = choice('What does it mean when the unknown disappears and a false statement is left?', ['There is no solution', 'Every number is a solution', 'The answer is 0', 'You made a mistake'], 'Nothing can make a false statement true, so there is no solution.')
  const every = choice('And if a true statement is left, such as 4 = 4?', ['Every number is a solution', 'There is no solution', 'The answer is 4', 'The answer is 0'], 'It is true whatever the unknown is, so every number works.')
  return lesson(`Solve ${input}`, [board(`Solve for ${v}`, work.lines, always ? every : what), board('Test it', look.lines, always ? what : every)], asQuiz([what, every, practice.linear(input)], [always ? `Every ${v} is a solution.` : 'This equation has no solution.', 'A false statement left over means no solution.', 'A true statement left over means every number works.']))
}

export function quadratic(input: string, left: Node, right: Node, p: number[], v: string): Lesson {
  const [c, b, a] = p
  const D = neat(b * b - 4 * a * c)
  const std = `${polyTex(p, v)} = 0`
  const root = Math.sqrt(Math.max(0, D))
  const [x1, x2] = [(-b + root) / (2 * a), (-b - root) / (2 * a)].map(neat)
  const start: Line[] = [
    [`This one has ${v} squared in it, so it is a quadratic equation. It can have two answers, one, or none.`, title('A quadratic equation')],
    ['Here it is.', formula('e0', `${tex(left, v)} = ${tex(right, v)}`, 'black')],
  ]
  if (!sameTex(`${tex(left, v)} = ${tex(right, v)}`, std)) start.push(['First bring everything to one side, so that the other side is zero.', formula('e1', std)])
  start.push(
    [`Now read off three numbers. The one before ${v} squared is a.`, write('a', `a = ${noted(a)}`, 'blue')],
    [`The one before ${v} is b, with its sign.`, write('b', `b = ${noted(b)}`, 'red')],
    ['And the plain number is c.', write('c', `c = ${noted(c)}`, 'green')],
    ['These three numbers are all we need. Watch the signs, that is where most mistakes happen.', point('b', 'circle')],
  )
  const solve: Line[] = [
    ['There is one formula that solves every quadratic equation.', title('The quadratic formula')],
    ['Minus b, plus or minus the square root of b squared minus four a c, all over two a.', formula('f', `${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}`)],
    ['Start with the part under the root. It tells us how many answers there are.', point('f', 'underline')],
    ['Put in our numbers.', formula('d', `b^2 - 4ac = ${show(b * b)} ${4 * a * c < 0 ? '+' : '-'} ${show(Math.abs(4 * a * c))} = ${show(D)}`, 'black')],
  ]
  if (D < 0) solve.push(['It is negative, and no real number has a negative square. So there is no real solution.', write('no', 'No real solution', 'red')], ['The graph will show us why.', point('no', 'underline')])
  else if (D === 0) solve.push(['It is exactly zero, so plus or minus nothing: there is just one answer.', formula('x1', `${v} = ${show(x1)}`, 'green')], ['One answer only. Let me tick it.', point('x1', 'tick', 'green')])
  else
    solve.push(
      [`It is positive, so there are two answers. ${exact(root) ? `Its root is ${say(root)}.` : ''}`.trim(), formula('d2', `\\sqrt{${show(D)}} ${equals(root)} ${show(root)}`, 'black')],
      ['Take the plus first.', formula('x1', answerTex(`${v}_1`, x1), 'green')],
      ['Then the minus.', formula('x2', answerTex(`${v}_2`, x2), 'green')],
      ['There they are, both answers.', point('x2', 'tick', 'green')],
    )
  const mid = -b / (2 * a)
  const reach = Math.max(2.5, (Math.abs(x1 - x2) / 2) * 1.9)
  const expr = `(${a})*x^2+(${b})*x+(${c})`
  const see: Line[] = [
    ['Let me show you what this looks like as a picture.', title('See it on the graph')],
    [`This is the curve of the left side. It is called a parabola, and it opens ${a > 0 ? 'upwards, like a cup' : 'downwards, like a hill'}.`, plot('g', [expr], [Number((mid - reach).toFixed(2)), Number((mid + reach).toFixed(2))])],
    [
      D < 0 ? 'It never touches the horizontal axis, so there is nowhere the value is zero. That is why there is no answer.' : D === 0 ? 'It touches the horizontal axis at exactly one point. That is our one answer.' : 'It crosses the horizontal axis twice. Those two crossings are our two answers.',
      write('n1', D < 0 ? '- Never touches zero' : D === 0 ? `- Touches zero at ${noted(x1)}` : `- Zero at ${noted(Math.min(x1, x2))} and ${noted(Math.max(x1, x2))}`, 'red'),
    ],
    ['So solving the equation simply means finding where the curve is at height zero.', write('n2', '- Solution = where the curve is zero')],
    ['Keep that picture in your head, and quadratics are not scary at all.', point('n2', 'highlight')],
  ]
  const twin = practice.quadratic(input, polyTex(p, 'x'))
  const how = choice(`The part under the root is $${show(D)}$. How many real answers are there?`, [ways(D < 0 ? 0 : D === 0 ? 1 : 2), 'No real solution', 'Exactly one', 'Two'], D < 0 ? 'A negative number has no real square root.' : D === 0 ? 'Plus or minus zero gives the same answer.' : 'A positive number under the root gives one answer with plus and one with minus.')
  const pages = [board('A quadratic equation', start), board('The quadratic formula', solve, how)]
  if (D >= 0) pages.push(board('Check it', checkLines(left, right, D ? [x1, x2] : [x1], v)))
  return lesson(
    `Solve ${input}`,
    [...pages, board('See it on the graph', see, twin)],
    asQuiz([how, twin, numberCheck('Which number is b in our equation?', b, [a, c, -b, b + 1], 'b is the number before the plain variable, with its sign.', `${input}b`)], [
      `The quadratic formula is $${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$.`,
      D < 0 ? 'Our equation has no real solution.' : `Our answers: $${[...new Set([x1, x2])].map((x) => answerTex(v, x)).join('$ and $')}$.`,
      'The answers are where the curve crosses the horizontal axis.',
    ]),
  )
}

/** An equation of the third degree or more: find one answer, divide it out, and carry on. */
export function higher(input: string, left: Node, right: Node, p: number[], v: string): Lesson {
  const roots = realRoots(p)
  const degree = p.length - 1
  const work = new Work(`The highest power here is ${degree}, so there can be up to ${degree} answers. The trick is to break it into smaller pieces.`, 'Break it into pieces')
  work.tex('Here it is.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  if (!sameTex(`${tex(left, v)} = ${tex(right, v)}`, `${polyTex(p, v)} = 0`)) work.tex('Bring everything to one side, so that the other side is zero.', `${polyTex(p, v)} = 0`)
  let rest = p
  const parts: string[] = []
  for (const x of roots.filter(exact)) {
    while (rest.length > 1 && Math.abs(valueAt(rest, x)) < 1e-6 * Math.max(...rest.map(Math.abs))) {
      const next = without(rest, x)
      parts.push(factorTex(x, v))
      const whole = `${parts.join(' ')}${next.length > 1 ? ` \\left(${polyTex(next, v)}\\right)` : next[0] === 1 ? '' : ` \\cdot ${show(next[0])}`} = 0`
      if (parts.length === 1) {
        if (x) work.talk('Now try small numbers, such as 1, minus 1, 2 and minus 2, until the left side becomes zero.')
        work.tex(x ? `${say(x)} works, the left side is zero. So we can take out this bracket.` : `Every term has ${v} in it, so take one ${v} out in front.`, whole)
      } else if (next.length > 1 || parts.length === 2) work.tex(next.length > 1 ? `Do it again: ${say(x)} makes the rest zero too.` : 'And the last piece falls apart as well.', whole)
      rest = next
    }
  }
  if (parts.length) work.mark('A product is zero only when one of its pieces is zero. So look at each piece by itself.', 'underline')
  else work.talk('No simple number fits here, so we find the answers on the graph, where the curve crosses zero.')
  if (parts.length && rest.length > 2 && roots.some((x) => !exact(x))) work.talk(`The bracket that is left has no simple answers, so there we use ${rest.length === 3 ? 'the quadratic formula' : 'the graph'}.`)
  if (!roots.length) work.note('The curve never reaches zero, so there is no real solution.', 'No real solution', 'red')
  roots.forEach((x, i) => work.tex(i ? 'And this one.' : roots.length === 1 ? 'This gives us the only real answer.' : 'This gives the first answer.', answerTex(roots.length > 1 ? `${v}_${i + 1}` : v, x), 'green'))
  if (parts.length && rest.length === 3 && roots.every(exact)) work.talk('The bracket that is left never becomes zero, so it gives no more answers.')
  work.mark('And we are done.', roots.length ? 'tick' : 'underline', 'green')
  return finish(input, left, right, roots, v, [board('Break it into pieces', work.lines, choice('Why is it useful to write the left side as a product?', ['A product is zero when one piece is zero', 'A product is always positive', 'It makes the numbers bigger', 'It removes the unknown'], 'So each small piece can be solved by itself.'))], practice.quadratic(input), ['Bring everything to one side, then split it into factors.', 'A product is zero when one of its factors is zero.'])
}

/** Adds the check, the graph and the quiz that every kind of equation shares. */
function finish(input: string, left: Node, right: Node, roots: number[], v: string, pages: ReturnType<typeof board>[], twin: ReturnType<typeof numberCheck>, summary: string[], many = ''): Lesson {
  const own = roots.length === 1 && !many ? numberCheck(`What is ${v} in our equation?`, roots[0], [-roots[0], roots[0] + 1, roots[0] * 2], 'We worked it out, and checked it on both sides.', input) : null
  const count = many
    ? choice('How many solutions does our equation have?', ['Endlessly many', 'Exactly one', 'Two', 'No real solution'], many)
    : countCheck(roots.length, roots.length ? `We found ${roots.length === 1 ? 'one' : roots.length}, and the graph shows the same.` : 'The two sides never meet on the graph.', input)
  const zero = choice('What do the meeting points on the graph show?', ['Where both sides are equal', 'Where the curve is steepest', 'Where both sides are zero', 'The largest value'], 'An equation asks when its two sides are equal. That is where the curves meet.')
  if (roots.length) pages.push(board('Check it', checkLines(left, right, roots, v), own ?? count))
  pages.push(board('See it on the graph', graphLines(left, right, roots, v), twin))
  return lesson(`Solve ${input}`, pages, asQuiz([own ?? count, zero, twin], [...summary, roots.length ? `The answer: $${roots.slice(0, 4).map((x) => answerTex(v, x)).join('$ or $')}$${many ? ', and it repeats' : ''}.` : 'There is no real solution.']))
}

/** Has x in the bottom of a fraction: multiply it away, and beware of dividing by zero. */
export function fractional(input: string, left: Node, right: Node, l: [number[], number[]], r: [number[], number[]], v: string): Lesson | null {
  const sameBottom = JSON.stringify(l[1]) === JSON.stringify(r[1])
  const [a, b] = sameBottom ? [l[0], r[0]] : [times(l[0], r[1]), times(r[0], l[1])]
  const p = polynomial(bin('-', polyOf(a), polyOf(b)))
  if (!p || p.length < 2) return null
  const bad = [...new Set([...realRoots(l[1]), ...realRoots(r[1])])]
  const all = realRoots(p)
  const roots = all.filter((x) => !bad.some((y) => Math.abs(x - y) < 1e-6))
  const work = new Work(`Here ${v} sits in the bottom of a fraction. Our plan: get rid of the fraction first.`, 'Clear the fraction')
  work.tex('Here it is.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  if (bad.length) work.note('One warning first. The bottom of a fraction must never be zero.', `- ${v} must not be ${bad.map(noted).join(' or ')}`, 'red')
  const bottoms = [...new Set((sameBottom ? [l[1]] : [l[1], r[1]]).filter((d) => d.length > 1).map((d) => polyTex(d, v)))]
  work.tex(`Multiply both sides by ${bottoms.length > 1 ? 'both bottoms' : 'the bottom'}, and the fraction is gone.`, `${polyTex(a, v)} = ${polyTex(b, v)}`)
  if (p.length === 2) {
    if (a[1] && b[1]) work.tex(`Collect the ${v} terms on one side and the numbers on the other.`, `${polyTex([0, p[1]], v)} = ${show(-p[0])}`)
    else if ((a[1] && a[0]) || (b[1] && b[0])) work.tex('Move the plain numbers to the other side.', `${polyTex([0, p[1]], v)} = ${show(-p[0])}`)
    if (Math.abs(p[1]) !== 1 || !a[1]) work.tex(Math.abs(p[1]) === 1 ? `So ${v} is this.` : `Divide by the number before ${v}.`, answerTex(v, all[0]), 'green')
  } else {
    work.tex(`Now bring everything to one side. It is an ordinary equation in ${v} now.`, `${polyTex(p, v)} = 0`)
    if (!all.length) work.note('No number makes this zero.', 'No real solution', 'red')
    else if (p.length === 3) work.talk('The quadratic formula solves it.')
    all.forEach((x, i) => work.tex(i ? 'And the other one.' : 'Here is an answer.', answerTex(all.length > 1 ? `${v}_${i + 1}` : v, x), 'green'))
  }
  for (const x of all.filter((y) => !roots.includes(y))) work.note(`But look at the warning: ${say(x)} would make the bottom zero. So we must throw it away.`, `${noted(x)} is not allowed`, 'red')
  work.mark(roots.length ? 'That is allowed, so we keep it.' : 'So nothing is left: there is no solution.', roots.length ? 'tick' : 'underline', roots.length ? 'green' : 'red')
  const warn = choice('Why do we check the bottom of the fraction?', ['Dividing by zero is not allowed', 'It must be a whole number', 'It must be positive', 'It must be larger than the top'], 'A value that makes the bottom zero can never be a solution.')
  return finish(input, left, right, roots, v, [board('Clear the fraction', work.lines, warn)], practice.linear(input), ['Multiply both sides by the bottom to clear a fraction.', 'Throw away answers that make a bottom zero.'])
}
const polyOf = (p: number[]): Node => p.map((c, i): Node => bin('*', num(c), bin('^', { k: 'x' }, num(i)))).reduce((a, b) => bin('+', a, b))

const count = (n: Node): number => (n.k === 'x' ? 1 : n.k === 'neg' || n.k === 'call' ? count(n.a) : n.k === 'bin' ? count(n.a) + count(n.b) : 0)
const ROOT = (n: number) => (n === 2 ? 'square root' : n === 3 ? 'cube root' : `${n}th root`)
const DEG = 180 / Math.PI

/** The unknown appears once: undo what was done to it, from the outside in. */
export function undo(input: string, left: Node, right: Node, v: string): Lesson | null {
  const flipped = hasX(right)
  const [from, to] = flipped ? [right, left] : [left, right]
  if (count(from) !== 1 || hasX(to)) return null
  const start = evaluate(to, 0)
  if (!isFinite(start)) return null
  const work = new Work(`The ${v} appears only once here. So we can undo what was done to it, one step at a time, from the outside in.`, 'Undo it step by step')
  work.tex('Here is what we start with.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  if (flipped) work.tex('Turn it around, so the unknown is on the left.', `${tex(from, v)} = ${tex(to, v)}`)
  const roots: number[] = []
  let endless = ''
  let power = 0
  const is = (n: Node, x: number) => `${tex(n, v)} ${equals(x)} ${show(x)}`
  const none = (why: string) => void work.note(why, 'No real solution', 'red')
  const go = (n: Node, value: number, depth = 0): void => {
    if (depth > 12) throw new Error('Too deep')
    const y = neat(value)
    const next = (a: Node, x: number, words: string, text = is(a, neat(x))) => {
      work.tex(words, text)
      go(a, x, depth + 1)
    }
    /** Two ways to go on. */
    const split = (a: Node, x: number, words: string) => {
      work.tex(words, `${tex(a, v)} ${exact(neat(x)) ? '=' : '\\approx'} \\pm ${show(neat(x))}`)
      if (a.k !== 'x') work.talk('Follow the plus first.')
      go(a, x, depth + 1)
      if (a.k !== 'x') work.tex('Now the minus.', is(a, neat(-x)))
      go(a, -x, depth + 1)
    }
    if (n.k === 'x') return void roots.push(y)
    if (n.k === 'neg') return next(n.a, -y, 'Flip the sign on both sides.')
    if (n.k === 'call') {
      if (n.fn === 'sqrt') return y < 0 ? none('A square root is never negative, so nothing fits here.') : next(n.a, y * y, 'The opposite of a square root is squaring. Square both sides.')
      if (n.fn === 'abs') {
        if (y < 0) return none('The bars mean the size of a number, and a size is never negative. So nothing fits.')
        return y === 0 ? next(n.a, 0, 'Only zero has size zero.') : split(n.a, y, `The bars mean the size of a number. So the inside is ${say(y)} or minus ${say(y)}.`)
      }
      if (n.fn === 'ln') return next(n.a, Math.exp(y), 'The opposite of the natural logarithm is e to the power.')
      if (n.fn === 'log') return next(n.a, 10 ** y, 'This logarithm asks: ten to which power? So the inside is ten to that power.')
      if (n.fn === 'exp') return y <= 0 ? none('e to any power is always positive, so nothing fits here.') : next(n.a, Math.log(y), 'The opposite of e to the power is the natural logarithm.')
      if (n.fn === 'sin' || n.fn === 'cos' || n.fn === 'tan') {
        if (n.fn !== 'tan' && Math.abs(y) > 1) return none(`The ${n.fn === 'sin' ? 'sine' : 'cosine'} always stays between minus 1 and 1, so nothing fits here.`)
        const first = n.fn === 'sin' ? Math.asin(y) : n.fn === 'cos' ? Math.acos(y) : Math.atan(y)
        const second = n.fn === 'sin' ? Math.PI - first : n.fn === 'cos' ? -first : first
        const angle = (x: number) => `${tex(n.a, v)} = ${show(neat(Number((x * DEG).toFixed(6))))}^\\circ \\approx ${decimal(x)}`
        const turn = n.fn === 'tan' ? 180 : 360
        endless = `The curve repeats itself every ${turn} degrees, so the answers repeat too.`
        next(n.a, first, `Ask it backwards: which angle has this ${n.fn === 'sin' ? 'sine' : n.fn === 'cos' ? 'cosine' : 'tangent'}? In degrees, and then in radians.`, angle(first))
        if (Math.abs(first - second) > 1e-9) next(n.a, second, n.fn === 'sin' ? 'There is a second angle with the same sine: 180 degrees minus the first.' : 'The cosine is the same for the negative angle.', angle(second))
        return
      }
      throw new Error('No opposite known')
    }
    if (n.k !== 'bin') throw new Error('Nothing to undo')
    const inA = hasX(n.a)
    const c = evaluate(inA ? n.b : n.a, 0)
    const inner = inA ? n.a : n.b
    if (!isFinite(c)) throw new Error('Not a number')
    if (n.op === '+') return next(inner, y - c, `${c > 0 ? 'Subtract' : 'Add'} ${say(Math.abs(c))} on both sides.`)
    if (n.op === '-') return inA ? next(inner, y + c, `${c > 0 ? 'Add' : 'Subtract'} ${say(Math.abs(c))} on both sides.`) : next(inner, c - y, `What must we take away from ${say(c)} to get ${say(y)}?`)
    if (n.op === '*') {
      if (!c) throw new Error('Zero')
      return next(inner, y / c, `Divide both sides by ${say(c)}.`)
    }
    if (n.op === '/') {
      if (inA) return next(inner, y * c, `Multiply both sides by ${say(c)}.`)
      return y === 0 || c === 0 ? none('A fraction is zero only when its top is zero, and this top never is.') : next(inner, c / y, `${say(c)} divided by what gives ${say(y)}? Swap the two.`)
    }
    if (inA) {
      power ||= c
      if (Number.isInteger(c) && c > 0) {
        if (c % 2) return next(inner, Math.sign(y) * Math.abs(y) ** (1 / c), `The opposite of the power ${c} is the ${ROOT(c)}. An odd power keeps the sign, so there is one answer.`)
        if (y < 0) return none('An even power is never negative, so nothing fits here.')
        return y === 0 ? next(inner, 0, 'Only zero has the power zero.') : split(inner, y ** (1 / c), `Take the ${ROOT(c)} on both sides. An even power hides the sign, so there are two ways: plus and minus.`)
      }
      if (y <= 0) return none('This power is always positive, so nothing fits here.')
      return next(inner, y ** (1 / c), 'Undo the power: raise both sides to one over that power.')
    }
    if (c <= 0 || c === 1) throw new Error('Not a power we can undo')
    if (y <= 0) return none(`${say(c)} to any power is always positive, so nothing fits here.`)
    const e = neat(Math.log(y) / Math.log(c))
    return next(inner, e, Number.isInteger(e) ? `Ask: ${say(c)} to which power gives ${say(y)}? It is ${say(e)}.` : `The unknown is in the power, so take logarithms: divide the log of ${say(y)} by the log of ${say(c)}.`)
  }
  try {
    go(from, start)
  } catch {
    return null
  }
  const good = [...new Set(roots)].filter((x) => Math.abs(evaluate(left, x) - evaluate(right, x)) < 1e-6 * Math.max(1, Math.abs(start))).sort((a, b) => a - b)
  if (roots.length && !good.length) return null
  if (good.length > 1) work.tex('So these are our answers.', good.map((x) => answerTex(v, x)).join(' \\;\\text{ or }\\; '), 'green')
  if (good.length) work.mark(endless || 'And we are done. Let me box that in.', 'circle', 'green')
  else work.mark('That is a complete answer too.', 'underline')
  const order = choice('In which order do we undo the steps?', ['From the outside in', 'From the inside out', 'From left to right', 'The order never matters'], 'The last thing that was done to the unknown is the first to be undone. It is like taking off shoes before socks.')
  const twin = Number.isInteger(power) && power > 1 && power < 6 ? practice.power(input, power, Math.abs(good[0] ?? 0)) : practice.linear(input)
  return finish(input, left, right, good, v, [board('Undo it step by step', work.lines, order)], twin, ['Undo the steps from the outside in.'], good.length ? endless : '')
}

/** No neat method: read the answers off the graph. */
export function byGraph(input: string, left: Node, right: Node, v: string): Lesson | null {
  const f = (x: number) => evaluate(left, x) - evaluate(right, x)
  const roots = crossings(f, 10)
  if (!roots.length) return null
  const shown = roots.slice(0, 4)
  const work = new Work(`Here ${v} appears in different places that do not combine, so no simple steps will free it. But the graph still gives us the answer.`, 'Use the graph')
  work.tex('Here it is.', `${tex(left, v)} = ${tex(right, v)}`, 'black')
  work.note('The idea: draw both sides as curves, and see where they meet.', '- Draw both sides')
  work.note('Near a meeting point, try numbers closer and closer, until both sides agree.', '- Close in on each meeting point')
  shown.forEach((x) => work.tex('That gives this one.', answerTex(v, x), 'green'))
  work.mark(roots.length > 4 ? 'There are more, these are the first ones between minus 10 and 10.' : 'These are the answers between minus 10 and 10.', 'underline', 'green')
  const idea = choice('Why can we not just free the unknown here?', ['It appears in places that do not combine', 'The numbers are too large', 'There is no answer', 'It is negative'], 'Our usual steps need all of the unknown in one place.')
  return finish(input, left, right, shown, v, [board('Use the graph', work.lines, idea)], practice.linear(input), ['When no steps work, draw both sides and find where they meet.'], roots.length > 4 ? 'The curves keep meeting again and again.' : '')
}

/** One equation in one unknown, by the method that fits. */
export function equation(input: string, left: Node, right: Node, v: string): Lesson | null {
  const [l, r] = [rational(left), rational(right)]
  if (l && r) {
    if (l[1].length > 1 || r[1].length > 1) return fractional(input, left, right, l, r, v)
    const p = polynomial(bin('-', left, right))
    if (!p) return null
    if (p.length === 1) return noUnknown(input, left, right, l[0], r[0], v)
    if (p.length === 2) return l[0].length <= 2 && r[0].length <= 2 ? linear(input, left, right, l[0], r[0], v) : linear(input, left, right, [p[0], p[1]], [0], v)
    return undo(input, left, right, v) ?? (p.length === 3 ? quadratic(input, left, right, p, v) : higher(input, left, right, p, v))
  }
  return undo(input, left, right, v) ?? byGraph(input, left, right, v)
}

/* Two unknowns. */

/** One straight-line equation: a·u + b·w = c. */
export interface Row {
  a: number
  b: number
  c: number
  text: string
}

const rowTex = ({ a, b, c }: Row, [u, w]: string[]) => {
  const part = (k: number, v: string) => (k ? `${Math.abs(k) === 1 ? '' : show(Math.abs(k))}${v}` : '')
  const first = a ? `${a < 0 ? '-' : ''}${part(a, u)}` : ''
  return `${first}${b ? (first ? ` ${b < 0 ? '-' : '+'} ${part(b, w)}` : `${b < 0 ? '-' : ''}${part(b, w)}`) : ''}${!a && !b ? '0' : ''} = ${show(c)}`
}
const lineExpr = ({ a, b, c }: Row) => `((${c})-(${a})*x)/(${b})`

/** "x + y = 5, x - y = 1" */
export function system(input: string, one: Row, two: Row, names: [string, string]): Lesson {
  const [u, w] = names
  const D = one.a * two.b - two.a * one.b
  const work = new Work(`Here are two equations with two unknowns, ${u} and ${w}. We need one pair of numbers that fits both.`, 'Two equations')
  work.tex('This is the first one.', rowTex(one, names), 'black')
  work.tex('And this is the second.', rowTex(two, names), 'black')
  work.talk(`The trick is to make one unknown disappear. Then only one is left, and that we can solve.`)
  // Make the easier unknown disappear.
  const dropW = Math.abs(one.b) === Math.abs(two.b) || (Math.abs(one.a) !== Math.abs(two.a) && Math.abs(one.b * two.b) <= Math.abs(one.a * two.a))
  const [k1, k2] = dropW ? [one.b, two.b] : [one.a, two.a]
  const gone = dropW ? w : u
  const scale = (row: Row, k: number): Row => ({ ...row, a: row.a * k, b: row.b * k, c: row.c * k })
  let [m1, m2] = [Math.abs(k2) || 1, Math.abs(k1) || 1]
  if (Math.abs(k1) === Math.abs(k2)) [m1, m2] = [1, 1]
  const [p, q] = k1 && k2 ? [scale(one, m1), scale(two, m2)] : [one, two]
  if (k1 && k2 && m1 !== 1) work.tex(`Multiply the first equation by ${say(m1)}.`, rowTex(p, names))
  if (k1 && k2 && m2 !== 1) work.tex(`Multiply the second one by ${say(m2)}. Now both have the same amount of ${gone}.`, rowTex(q, names))
  const sign = !k1 || !k2 ? 0 : k1 * k2 < 0 ? 1 : -1
  const sum: Row = sign ? { a: p.a + sign * q.a, b: p.b + sign * q.b, c: p.c + sign * q.c, text: '' } : k1 ? two : one
  if (sign) work.tex(`${sign > 0 ? 'Add the two equations' : 'Subtract the second from the first'}. The ${gone} disappears.`, rowTex(sum, names))
  else work.tex(`One of them has only one unknown already, so start there.`, rowTex(sum, names))
  const add = choice(`Why do we ${sign < 0 ? 'subtract' : 'add'} the two equations?`, ['To make one unknown disappear', 'To make the numbers bigger', 'To find both answers at once', 'Because the order says so'], 'With only one unknown left, the equation is easy to solve.')
  const picture = (says: string, note: string): Line[] => [
    ['Now look at it as a picture.', title('See it on the graph')],
    one.b && two.b
      ? ['Each equation is a straight line. Blue is the first, red is the second.', plot('g', [lineExpr(one), lineExpr(two)], D ? [Math.floor(X0 - 4), Math.ceil(X0 + 4)] : [-5, 5])]
      : ['Each equation is a straight line, and both must be true at the same time.', write('g0', '- Each equation is a line')],
    [says, write('n1', note, 'red')],
    [D ? 'One pair for both equations: that is all we were looking for.' : 'So the picture tells the same story.', point('n1', 'underline')],
  ]
  const X0 = D ? neat((one.c * two.b - two.c * one.b) / D) : 0
  const Y0 = D ? neat((one.a * two.c - two.a * one.c) / D) : 0
  const meet = choice('On the graph, where is the solution of two line equations?', ['Where the lines cross', 'Where a line is steepest', 'Where a line starts', 'Anywhere on one line'], 'Only the crossing point lies on both lines.')
  const many = choice('Two lines run side by side and never cross. How many solutions are there?', ['None', 'Exactly one', 'Two', 'Endlessly many'], 'No point lies on both lines.')
  if (!D) {
    const same = Math.abs(sum.c) < 1e-9
    work.note(same ? 'Zero equals zero is always true. Both equations say the same thing, so every pair on that line works.' : 'That can never be true. So no pair of numbers fits both equations.', same ? 'Endlessly many solutions' : 'No solution', same ? 'green' : 'red')
    work.mark('That is a real answer too.', 'underline')
    return lesson(`Solve ${input}`, [board('Two equations', work.lines, add), board('See it on the graph', picture(same ? 'Both equations draw the very same line.' : 'The two lines run side by side and never cross.', same ? '- The same line twice' : '- The lines never cross'), many)], asQuiz([add, meet, many], [same ? 'Both equations describe the same line.' : 'The two lines are parallel, so there is no solution.', 'Add or subtract to make one unknown disappear.']))
  }
  const [firstName, first, k] = sum.a ? [u, X0, sum.a] : [w, Y0, sum.b]
  if (k !== 1) work.tex(k === -1 ? 'Flip the sign.' : `Divide by ${say(k)}.`, answerTex(firstName, first), 'green')
  const back = (sum.a ? one.b : one.a) ? one : two
  const [secondName, second, know, need] = sum.a ? [w, Y0, back.a, back.b] : [u, X0, back.b, back.a]
  const spot = sum.a ? [polyTex([0, know], `\\left(${show(first)}\\right)`), polyTex([0, need], w)] : [polyTex([0, need], u), polyTex([0, know], `\\left(${show(first)}\\right)`)]
  if (know) work.tex(`Now put ${say(first)} in place of ${firstName} in the ${back === one ? 'first' : 'second'} equation.`, `${`${spot[0]} + ${spot[1]}`.replace('+ -', '- ')} = ${show(back.c)}`)
  work.tex(`And that gives us ${secondName}.`, answerTex(secondName, second), 'green')
  work.mark('Both unknowns are found.', 'tick', 'green')
  const check = new Work('Always test the pair in both equations.', 'Check it')
  for (const [i, row] of [one, two].entries()) check.tex(i ? 'Now the second.' : 'The first equation.', `${show(neat(row.a * X0))} + ${show(neat(row.b * Y0))} = ${show(row.c)}`.replace('+ -', '- '))
  check.mark('Both are true, so the pair is right.', 'tick', 'green')
  const own = choice('Which pair solves our two equations?', [[X0, Y0], [Y0, X0], [X0 + 1, Y0], [X0, Y0 - 1], [X0 - 1, Y0 + 2]].map(([x, y]) => `$${u} = ${show(x)},\\; ${w} = ${show(y)}$`), 'Put the pair into both equations, and both are true.', input)
  return lesson(
    `Solve ${input}`,
    [board('Two equations', work.lines, add), board('Check it', check.lines, own), board('See it on the graph', picture(`They cross at one point: ${u} is ${say(X0)}, and ${w} is ${say(Y0)}.`, `- Cross at (${noted(X0)}, ${noted(Y0)})`), meet)],
    asQuiz([own, meet, add, many], ['Add or subtract the equations to make one unknown disappear.', `The answer is $${answerTex(u, X0)}$ and $${answerTex(w, Y0)}$.`, 'On a graph, it is the point where the two lines cross.']),
  )
}

/** "x + y = 5": one equation, two unknowns, so a whole line of answers. */
export function pairs(input: string, row: Row, names: [string, string]): Lesson {
  const [u, w] = names
  const { a, b, c } = row
  const line = simplify(bin('/', bin('-', num(c), bin('*', num(a), { k: 'x' })), num(b)))
  const other = (x: number) => neat((c - a * x) / b)
  const tidy = polyTex([neat(c / b), neat(-a / b)], u)
  const work = new Work(`One equation, but two unknowns: ${u} and ${w}. So there is not one answer, there are endlessly many pairs.`, 'Many answers')
  work.tex('Here it is.', rowTex(row, names), 'black')
  work.tex(`Free ${w} by moving everything else to the other side.`, `${w} = ${tidy}`)
  work.talk(`Now choose any ${u} you like, and this tells you the ${w} that fits.`)
  for (const x of [0, 1, 2]) work.note(`Take ${u} equal to ${x}, and ${w} is ${say(other(x))}.`, `- ${u} = ${x} gives ${w} = ${noted(other(x))}`, 'blue')
  work.mark('Every one of these pairs is a correct answer.', 'tick', 'green')
  const see: Line[] = [
    ['Put all those pairs on a graph, and something nice happens.', title('All answers make a line')],
    ['They lie on one straight line.', plot('g', [plotable(line)], [-6, 6])],
    ['Every point on the line is a pair that works.', write('n1', '- Every point is an answer', 'green')],
    [`To get one single answer, you need a second equation, such as ${u} minus ${w} equals 1.`, write('n2', '- Two unknowns need two equations')],
    ['Type both equations with a comma between them, and I will solve them together.', point('n2', 'underline')],
  ]
  const own = numberCheck(`If ${u} is 3, what is ${w}?`, other(3), [other(3) + 1, other(4), -other(3), 3], `Put 3 in place of ${u} and work it out.`, input)
  const why = choice(`How many pairs of ${u} and ${w} fit one such equation?`, ['Endlessly many', 'Exactly one', 'Two', 'None'], `For every ${u} there is a ${w} that fits.`)
  const need = choice('How many equations do you need for one single answer with two unknowns?', ['Two', 'One', 'Three', 'It never works'], 'Each equation is a line, and two lines cross at one point.')
  return lesson(`Solve ${input}`, [board('Many answers', work.lines, own), board('All answers make a line', see, need)], asQuiz([why, own, need], [`We can write it as $${w} = ${tidy}$.`, 'One equation with two unknowns has endlessly many answers.', 'Two equations give one crossing point.']))
}

/* Inequalities. */

export type Sign = '<' | '>' | '<=' | '>='
const SIGN_TEX: Record<Sign, string> = { '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' }
const SIGN_SAY: Record<Sign, string> = { '<': 'less than', '>': 'greater than', '<=': 'at most', '>=': 'at least' }
const TURN: Record<Sign, Sign> = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' }

/** A number line with the answers thick; null as an end means it goes on for ever. */
function numberLine(from: number | null, to: number | null, open: boolean, outside = false): string {
  const ends = [from, to].filter((x): x is number => x !== null)
  const at = (x: number) => (ends.length === 1 ? 200 : x === from ? 130 : 270)
  const [l, r] = [from === null ? 30 : at(from), to === null ? 370 : at(to)]
  const thick = (x1: number, x2: number, way = '') => `<line x1="${x1}" y1="150" x2="${x2}" y2="150" stroke="#16a34a" stroke-width="9"${way}/>`
  const arrow = ' marker-end="url(#arrow)"'
  return `<g id="line"><line x1="20" y1="150" x2="380" y2="150" stroke="#1f2937" stroke-width="3"/></g><g id="range">${outside ? thick(l, 35, arrow) + thick(r, 365, arrow) : from === null && to !== null ? thick(r, 35, arrow) : to === null ? thick(l, 365, arrow) : thick(l, r)}</g><g id="ends">${ends.map((x) => `<circle cx="${at(x)}" cy="150" r="10" fill="${open ? '#ffffff' : '#16a34a'}" stroke="#16a34a" stroke-width="4"/><text x="${at(x)}" y="205" font-size="24" text-anchor="middle">${decimal(x)}</text>`).join('')}</g>`
}

export function inequality(input: string, left: Node, right: Node, sign: Sign, v: string): Lesson | null {
  const [l, r] = [polynomial(left), polynomial(right)]
  const p = l && r && polynomial(bin('-', left, right))
  if (!l || !r || !p || p.length > 3) return null
  const open = sign === '<' || sign === '>'
  const holds = (x: number) => (sign === '<' ? x < 0 : sign === '>' ? x > 0 : sign === '<=' ? x <= 0 : x >= 0)
  const start = `${tex(left, v)} ${SIGN_TEX[sign]} ${tex(right, v)}`
  const flip = choice('When does the sign of an inequality turn around?', ['When you multiply or divide by a negative number', 'When you add a number', 'When you subtract a number', 'It never does'], 'For example, 2 is less than 3, but minus 2 is greater than minus 3.')
  const dot = choice('What does an open circle on the number line mean?', ['The number itself is not included', 'The number itself is included', 'The answer is zero', 'There is no answer'], 'Open means the end point is left out. A filled dot includes it.')
  if (p.length === 1) {
    const yes = holds(p[0])
    const work = new Work(`An inequality compares two sides. Let us see which ${v} make it true.`, 'Solve the inequality')
    work.tex('Here it is.', start, 'black')
    work.tex(`Take the ${v} terms away on both sides, and ${v} is gone.`, `${show(l[0])} ${SIGN_TEX[sign]} ${show(r[0])}`)
    work.note(yes ? 'That is always true, so every number works.' : 'That is never true, so no number works.', yes ? `Every ${v} works` : 'No solution', yes ? 'green' : 'red')
    work.mark('And that is the answer.', 'circle', 'green')
    return lesson(`Solve ${input}`, [board('Solve the inequality', work.lines, flip)], asQuiz([flip, dot, practice.linear(input)], [yes ? `Every ${v} is a solution.` : 'There is no solution.']))
  }
  if (p.length === 2) {
    const work = new Work('This works almost like an equation, with one extra rule. Let us go step by step.', 'Solve the inequality')
    work.tex('Here it is.', start, 'black')
    if (!sameTex(start, `${polyTex(l, v)} ${SIGN_TEX[sign]} ${polyTex(r, v)}`)) work.tex('First tidy up each side.', `${polyTex(l, v)} ${SIGN_TEX[sign]} ${polyTex(r, v)}`)
    const a = p[1]
    const c = neat(-p[0])
    if (!sameTex(`${polyTex(l, v)} ${polyTex(r, v)}`, `${polyTex([0, a], v)} ${show(c)}`)) work.tex(`Move the ${v} to the left and the plain numbers to the right.`, `${polyTex([0, a], v)} ${SIGN_TEX[sign]} ${show(c)}`)
    const x = neat(c / a)
    const end = a < 0 ? TURN[sign] : sign
    if (a < 0) {
      work.talk('Now careful. Here comes the extra rule: dividing by a negative number turns the sign around.')
      work.tex(`Divide by ${say(a)}, and turn the sign.`, `${v} ${SIGN_TEX[end]} ${show(x)}`, 'green')
    } else if (a !== 1) work.tex(`Divide both sides by ${say(a)}. That is positive, so the sign stays.`, `${v} ${SIGN_TEX[end]} ${show(x)}`, 'green')
    work.mark(`So every number ${SIGN_SAY[end]} ${say(x)} works.`, 'circle', 'green')
    const up = end === '>' || end === '>='
    const see: Line[] = [
      ['The answer is not one number, it is a whole range. Let me draw it.', title('On the number line')],
      ['Here is the number line, with all the answers in green.', draw('d', numberLine(up ? x : null, up ? null : x, open))],
      [open ? `The circle is open, because ${say(x)} itself does not work.` : `The dot is filled, because ${say(x)} itself works too.`, point('d.ends', 'circle')],
      [`Test one number: ${say(up ? Math.floor(x) + 2 : Math.ceil(x) - 2)} is in the green part, and it makes the inequality true.`, write('t', `- Test ${v} = ${up ? Math.floor(x) + 2 : Math.ceil(x) - 2}`)],
      ['Testing one number like this is the quickest check.', point('t', 'tick', 'green')],
    ]
    const own = choice(`Which number makes our inequality true?`, up ? [x + 2, x - 1, x - 3, x - 5].map((n) => `$${show(n)}$`) : [x - 2, x + 1, x + 3, x + 5].map((n) => `$${show(n)}$`), `It must be ${SIGN_SAY[end]} ${say(x)}.`, input)
    return lesson(`Solve ${input}`, [board('Solve the inequality', work.lines, flip), board('On the number line', see, own)], asQuiz([own, flip, dot], [`The answer is $${v} ${SIGN_TEX[end]} ${show(x)}$.`, 'Dividing by a negative number turns the sign around.', 'The answer is a whole range of numbers.']))
  }
  const roots = realRoots(p)
  const work = new Work(`With ${v} squared, we first find where the two sides are equal. Those points cut the number line into pieces.`, 'Find the borders')
  work.tex('Here it is.', start, 'black')
  if (!sameTex(start, `${polyTex(p, v)} ${SIGN_TEX[sign]} 0`)) work.tex('Bring everything to one side.', `${polyTex(p, v)} ${SIGN_TEX[sign]} 0`)
  if (roots.length) roots.forEach((x, i) => work.tex(i ? 'And here.' : 'It is exactly zero here.', answerTex(v, x)))
  else work.talk('It is never exactly zero, so the sign never changes.')
  const [a, b] = roots
  const middle = roots.length === 2 && holds(valueAt(p, (a + b) / 2))
  const outer = holds(valueAt(p, (roots[0] ?? 0) - 1))
  const answer = roots.length === 2 ? (middle ? `${show(a)} ${open ? '<' : '\\le'} ${v} ${open ? '<' : '\\le'} ${show(b)}` : `${v} ${open ? '<' : '\\le'} ${show(a)} \\;\\text{ or }\\; ${v} ${open ? '>' : '\\ge'} ${show(b)}`) : outer ? (roots.length && open ? `${v} \\ne ${show(a)}` : `\\text{every } ${v}`) : roots.length && !open ? `${v} = ${show(a)}` : '\\text{no solution}'
  if (roots.length) work.talk('Now test one number in each piece, and keep the pieces where it is true.')
  work.tex(roots.length === 2 ? (middle ? 'It is true between the two borders.' : 'It is true outside the two borders.') : 'So this is the answer.', answer, 'green')
  work.mark('That is our answer.', 'circle', 'green')
  const middleOf = roots.length ? (roots[0] + roots[roots.length - 1]) / 2 : -p[1] / (2 * p[2])
  const reach = Math.max(2.5, roots.length === 2 ? b - a : 0)
  const see: Line[] = [
    ['The picture makes it clear.', title('See it on the graph')],
    [`This is the curve. We want the part ${sign.startsWith('<') ? 'below' : 'above'} zero.`, plot('g', [plotable(simplify(polyOf(p)))], [Number((middleOf - reach).toFixed(2)), Number((middleOf + reach).toFixed(2))])],
    [roots.length === 2 ? `The curve is ${sign.startsWith('<') ? 'below' : 'above'} zero ${middle ? 'between' : 'outside'} its two crossings.` : 'Look at which side of zero the curve stays.', write('n', `- We want the part ${sign.startsWith('<') ? 'below' : 'above'} zero`, 'red')],
    ['The crossings are the borders, and the curve tells you which side.', point('n', 'underline')],
  ]
  if (roots.length === 2) see.splice(3, 0, ['And here is the answer on the number line.', draw('d', numberLine(a, b, open, !middle))])
  const border = choice('What do we find first in a quadratic inequality?', ['Where the two sides are equal', 'The largest number', 'The middle of the curve', 'The steepest point'], 'Those points are the borders between true and false.')
  return lesson(`Solve ${input}`, [board('Find the borders', work.lines, border), board('See it on the graph', see, dot)], asQuiz([border, dot, flip], [`The answer is $${answer}$.`, 'Find the borders first, then test one number in each piece.']))
}
