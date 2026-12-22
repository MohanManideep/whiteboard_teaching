import { evaluate, parse, type Node } from '../expr'
import type { Lesson, Page, Quiz } from '../schema'
import { board, formula, plot, point, title, write, type Check, type Line } from './beats'
import { seeded, shuffled } from './text'

/** Works maths out step by step at the board: equations, derivatives, sums and graphs. No AI involved. */

const num = (v: number): Node => ({ k: 'num', v })
const bin = (op: '+' | '-' | '*' | '/' | '^', a: Node, b: Node): Node => ({ k: 'bin', op, a, b })
const isNum = (n: Node): n is { k: 'num'; v: number } => n.k === 'num'
const is = (n: Node, v: number): boolean => n.k === 'num' && n.v === v
const hasX = (n: Node): boolean => n.k === 'x' || (n.k === 'neg' && hasX(n.a)) || (n.k === 'call' && hasX(n.a)) || (n.k === 'bin' && (hasX(n.a) || hasX(n.b)))
const same = (a: Node, b: Node) => JSON.stringify(a) === JSON.stringify(b)

export const show = (v: number): string => {
  if (!isFinite(v)) return '\\infty'
  const r = Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(6))
  return String(r)
}

/** Tidies a formula: drops "+ 0" and "1 *", and does the sums it can. */
export function simplify(n: Node): Node {
  if (n.k === 'neg') {
    const a = simplify(n.a)
    return isNum(a) ? num(-a.v) : a.k === 'neg' ? a.a : { k: 'neg', a }
  }
  if (n.k === 'call') return { ...n, a: simplify(n.a) }
  if (n.k !== 'bin') return n
  const a = simplify(n.a)
  const b = simplify(n.b)
  if (isNum(a) && isNum(b)) {
    const v = evaluate(bin(n.op, a, b), 0)
    if (isFinite(v) && (n.op !== '/' || Number.isInteger(v))) return num(v)
  }
  switch (n.op) {
    case '+':
      if (is(a, 0)) return b
      if (is(b, 0)) return a
      if (b.k === 'neg') return simplify(bin('-', a, b.a))
      if (isNum(b) && b.v < 0) return bin('-', a, num(-b.v))
      if (same(a, b)) return simplify(bin('*', num(2), a))
      break
    case '-':
      if (is(b, 0)) return a
      if (is(a, 0)) return simplify({ k: 'neg', a: b })
      if (b.k === 'neg') return simplify(bin('+', a, b.a))
      if (isNum(b) && b.v < 0) return bin('+', a, num(-b.v))
      if (same(a, b)) return num(0)
      break
    case '*':
      if (is(a, 0) || is(b, 0)) return num(0)
      if (is(a, 1)) return b
      if (is(b, 1)) return a
      if (is(a, -1)) return simplify({ k: 'neg', a: b })
      if (a.k === 'neg') return simplify({ k: 'neg', a: bin('*', a.a, b) })
      if (b.k === 'neg') return simplify({ k: 'neg', a: bin('*', a, b.a) })
      if (isNum(b)) return simplify(bin('*', b, a))
      if (b.k === 'bin' && b.op === '*' && isNum(b.a)) return simplify(bin('*', isNum(a) ? num(a.v * b.a.v) : bin('*', b.a, a), b.b))
      break
    case '/':
      if (is(a, 0)) return num(0)
      if (is(b, 1)) return a
      break
    case '^':
      if (is(b, 1)) return a
      if (is(b, 0)) return num(1)
      break
  }
  return bin(n.op, a, b)
}

const LEVEL = { '+': 1, '-': 1, '*': 2, '/': 3, '^': 4 } as const
const FN_TEX: Record<string, string> = { sin: '\\sin', cos: '\\cos', tan: '\\tan', asin: '\\arcsin', acos: '\\arccos', atan: '\\arctan', sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', ln: '\\ln', log: '\\log', exp: '\\exp' }

export function tex(n: Node, v = 'x'): string {
  const go = (m: Node): string => tex(m, v)
  const wrapIf = (m: Node, yes: boolean) => (yes ? `\\left(${go(m)}\\right)` : go(m))
  const level = (m: Node) => (m.k === 'bin' ? LEVEL[m.op] : m.k === 'neg' || (m.k === 'num' && m.v < 0) ? 1 : 5)
  switch (n.k) {
    case 'num':
      return show(n.v)
    case 'const':
      return n.name === 'pi' ? '\\pi' : 'e'
    case 'x':
      return v
    case 'neg':
      return `-${wrapIf(n.a, level(n.a) < 2)}`
    case 'call':
      if (n.fn === 'sqrt') return `\\sqrt{${go(n.a)}}`
      if (n.fn === 'abs') return `\\left|${go(n.a)}\\right|`
      if (n.fn === 'exp') return `e^{${go(n.a)}}`
      return n.a.k === 'x' ? `${FN_TEX[n.fn] ?? `\\mathrm{${n.fn}}`} ${v}` : `${FN_TEX[n.fn] ?? `\\mathrm{${n.fn}}`}\\left(${go(n.a)}\\right)`
    case 'bin':
      if (n.op === '/') return `\\frac{${go(n.a)}}{${go(n.b)}}`
      if (n.op === '^') return `${wrapIf(n.a, level(n.a) < 5 || n.a.k === 'call')}^{${go(n.b)}}`
      if (n.op === '*') {
        const digit = n.b.k === 'num' || (n.b.k === 'bin' && /^[\d-]/.test(go(n.b)) && n.b.op !== '/')
        return `${wrapIf(n.a, level(n.a) < 2)}${digit ? ' \\cdot ' : ' '}${wrapIf(n.b, level(n.b) < 2)}`
      }
      return `${go(n.a)} ${n.op} ${wrapIf(n.b, level(n.b) < 2)}`
    default:
      return ''
  }
}

interface Rule {
  say: string
  f: Node
  d: Node
}

/** The derivative, and the rules used on the way. */
export function derive(n: Node, rules: Rule[] = []): Node {
  const x: Node = { k: 'x' }
  const rule = (say: string, d: Node): Node => {
    const s = simplify(d)
    if (!rules.some((r) => same(r.f, n))) rules.push({ say, f: n, d: s })
    return s
  }
  if (!hasX(n)) return num(0)
  switch (n.k) {
    case 'x':
      return num(1)
    case 'neg':
      return simplify({ k: 'neg', a: derive(n.a, rules) })
    case 'call': {
      const u = n.a
      const outer: Record<string, () => Node> = {
        sin: () => ({ k: 'call', fn: 'cos', a: u }),
        cos: () => ({ k: 'neg', a: { k: 'call', fn: 'sin', a: u } }),
        tan: () => bin('/', num(1), bin('^', { k: 'call', fn: 'cos', a: u }, num(2))),
        exp: () => ({ k: 'call', fn: 'exp', a: u }),
        ln: () => bin('/', num(1), u),
        log: () => bin('/', num(1), bin('*', u, { k: 'call', fn: 'ln', a: num(10) })),
        sqrt: () => bin('/', num(1), bin('*', num(2), { k: 'call', fn: 'sqrt', a: u })),
        asin: () => bin('/', num(1), { k: 'call', fn: 'sqrt', a: bin('-', num(1), bin('^', u, num(2))) }),
        atan: () => bin('/', num(1), bin('+', num(1), bin('^', u, num(2)))),
        sinh: () => ({ k: 'call', fn: 'cosh', a: u }),
        cosh: () => ({ k: 'call', fn: 'sinh', a: u }),
      }
      const f = outer[n.fn]
      if (!f) throw new Error(`No rule for ${n.fn}`)
      if (same(u, x)) return rule(`This is a standard one that is worth knowing by heart.`, f())
      const inner = derive(u, rules)
      return rule('Here one function sits inside another, so we use the chain rule: the outside first, times the derivative of the inside.', bin('*', inner, f()))
    }
    case 'bin': {
      const { op, a, b } = n
      if (op === '+' || op === '-') return simplify(bin(op, derive(a, rules), derive(b, rules)))
      if (op === '*') {
        if (!hasX(a)) return rule('A number in front just stays there and multiplies.', bin('*', a, derive(b, rules)))
        if (!hasX(b)) return rule('A number in front just stays there and multiplies.', bin('*', b, derive(a, rules)))
        return rule('Two things multiplied, so we use the product rule: the first changes while the second waits, then the other way round.', bin('+', bin('*', derive(a, rules), b), bin('*', a, derive(b, rules))))
      }
      if (op === '/') {
        if (!hasX(b)) return rule('Dividing by a number just divides the derivative too.', bin('/', derive(a, rules), b))
        return rule('One thing over another, so we use the quotient rule.', bin('/', bin('-', bin('*', derive(a, rules), b), bin('*', a, derive(b, rules))), bin('^', b, num(2))))
      }
      if (!hasX(b)) {
        const power = simplify(bin('*', b, bin('^', a, simplify(bin('-', b, num(1))))))
        if (same(a, x)) return rule('The power rule: bring the power down in front, and lower the power by one.', power)
        return rule('A power with something inside: bring the power down, lower it by one, and multiply by the derivative of the inside.', bin('*', power, derive(a, rules)))
      }
      if (!hasX(a)) {
        const own = a.k === 'const' && a.name === 'e'
        const grown = own ? n : bin('*', n, { k: 'call', fn: 'ln', a })
        return rule(own ? 'The special one: e to the x is its own derivative.' : 'For a number raised to x, we get itself back, times the natural log of the number.', bin('*', derive(b, rules), grown))
      }
      throw new Error('No rule for this power')
    }
  }
  throw new Error('No rule for this')
}

/** The coefficients of a polynomial, lowest power first; null when it is not one (or above degree 4). */
export function polynomial(n: Node): number[] | null {
  const trim = (p: number[]) => {
    while (p.length > 1 && Math.abs(p[p.length - 1]) < 1e-12) p.pop()
    return p
  }
  const mul = (p: number[], q: number[]) => {
    const out = new Array<number>(p.length + q.length - 1).fill(0)
    p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)))
    return out
  }
  const go = (m: Node): number[] | null => {
    if (m.k === 'num') return [m.v]
    if (m.k === 'x') return [0, 1]
    if (!hasX(m)) return [evaluate(m, 0)]
    if (m.k === 'neg') return go(m.a)?.map((v) => -v) ?? null
    if (m.k !== 'bin') return null
    const a = go(m.a)
    if (!a) return null
    if (m.op === '^') {
      if (!isNum(m.b) || !Number.isInteger(m.b.v) || m.b.v < 0 || m.b.v > 4) return null
      let out = [1]
      for (let i = 0; i < m.b.v; i++) out = mul(out, a)
      return out
    }
    const b = go(m.b)
    if (!b) return null
    if (m.op === '/') return b.length === 1 && b[0] ? a.map((v) => v / b[0]) : null
    if (m.op === '*') return mul(a, b)
    return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + (m.op === '+' ? 1 : -1) * (b[i] ?? 0))
  }
  const p = go(n)
  return p && p.every(isFinite) ? trim(p) : null
}

function polyTex(p: number[], v: string): string {
  let s = ''
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i]
    if (Math.abs(c) < 1e-12 && p.length > 1) continue
    const size = Math.abs(c)
    const part = `${i && size === 1 ? '' : show(size)}${i ? v : ''}${i > 1 ? `^{${i}}` : ''}`
    s += s ? ` ${c < 0 ? '-' : '+'} ${part}` : `${c < 0 ? '-' : ''}${part}`
  }
  return s || '0'
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/** a / b as a tidy fraction when both are whole numbers. */
function ratio(a: number, b: number): string {
  if (Number.isInteger(a) && Number.isInteger(b) && b) {
    const g = gcd(a, b) || 1
    const [n, d] = [(a / g) * Math.sign(b), Math.abs(b / g)]
    return d === 1 ? show(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
  }
  return show(a / b)
}
const say = (v: number) => show(v).replace('-', 'minus ')

const numberCheck = (ask: string, right: number, wrong: number[], why: string, seed: string): Check => {
  const others = [...new Set(wrong.map((w) => show(w)))].filter((w) => w !== show(right)).slice(0, 3)
  const options = shuffled([show(right), ...others], seeded(seed)).map((o) => `$${o}$`)
  return { ask, options, answer: options.indexOf(`$${show(right)}$`), why }
}

const sameTex = (a: string, b: string) => a.replace(/\s/g, '') === b.replace(/\s/g, '')
/** The same question with its options in another order. */
const mix = (c: Check): Check => {
  const options = shuffled(c.options, seeded(c.ask))
  return { ...c, options, answer: options.indexOf(c.options[c.answer]) }
}

const lesson = (name: string, pages: Page[], quiz: Quiz): Lesson => ({ title: name, language: 'en', pages, quiz })
const asQuiz = (checks: Check[], summary: string[]): Quiz => ({ questions: checks.map((c) => ({ question: c.ask, options: c.options, answer: c.answer, explanation: c.why })), summary })

function linear(input: string, left: Node, right: Node, l: number[], r: number[], v: string): Lesson {
  const [b1, a1 = 0] = l
  const [b2, a2 = 0] = r
  const a = a1 - a2
  const c = b2 - b1
  const x = c / a
  const lines: Line[] = [
    [`Let's solve this equation together. We want ${v} all alone on one side.`, title('Solve for ' + v)],
    ['Here is what we start with.', formula('e0', `${tex(left, v)} = ${tex(right, v)}`, 'black')],
    ['Think of the equals sign as a balance. Whatever we do on one side, we must also do on the other.', point('e0', 'circle')],
  ]
  const wasSimple = sameTex(tex(left, v), polyTex(l, v)) && sameTex(tex(right, v), polyTex(r, v))
  if (!wasSimple) lines.push(['First tidy up each side: multiply out and collect what belongs together.', formula('e1', `${polyTex(l, v)} = ${polyTex(r, v)}`)])
  if (a2) lines.push([`Bring every ${v} to the left: ${a2 > 0 ? 'subtract' : 'add'} ${Math.abs(a2) === 1 ? '' : `${show(Math.abs(a2))} `}${v} on both sides.`, formula('e2', `${polyTex([b1, a], v)} = ${show(b2)}`)])
  if (b1) lines.push([`Now move the plain number: ${b1 > 0 ? 'subtract' : 'add'} ${show(Math.abs(b1))} on both sides.`, formula('e3', `${polyTex([0, a], v)} = ${show(c)}`)])
  if (a !== 1) lines.push([a === -1 ? 'Flip the sign on both sides.' : `Divide both sides by ${say(a)}, and ${v} is free.`, formula('e4', `${v} = ${ratio(c, a)}`)])
  lines.push(['And that is our answer. Let me box it in.', point(a !== 1 ? 'e4' : b1 ? 'e3' : a2 ? 'e2' : wasSimple ? 'e0' : 'e1', 'circle', 'green')])
  const check: Line[] = [
    ['A good habit: always check the answer by putting it back in.', title('Check it')],
    [`Put ${say(x)} in place of ${v} on the left side.`, formula('c1', `${tex(left, `(${show(x)})`)} = ${show(evaluate(left, x))}`)],
    ['Now do the same on the right side.', formula('c2', `${tex(right, `(${show(x)})`)} = ${show(evaluate(right, x))}`)],
    ['Both sides give the same number, so the balance holds. The answer is right!', point('c2', 'tick', 'green')],
    ['The recipe to remember is this.', write('r1', `- Collect the ${v} terms on one side`)],
    ['Then get the plain numbers out of the way.', write('r2', '- Move the numbers to the other')],
    ['Three small moves, and any equation like this one opens up.', write('r3', `- Divide by the number before ${v}`)],
  ]
  // A twin of the problem, for practice.
  const y = x + 2 === 0 || !Number.isInteger(x) ? 3 : x + 2
  const [pa, pb] = [Math.abs(Math.round(a)) + 1 || 2, 4]
  const practice = numberCheck(`Your turn. Solve $${polyTex([pb, pa], v)} = ${show(pa * y + pb)}$`, y, [y + 1, y - 1, pa * y, -y], `Subtract ${pb} on both sides, then divide by ${pa}. That gives ${say(y)}.`, input)
  const own = numberCheck(`What is ${v} in our equation?`, x, [-x, x + 1, x - 1, x * 2], `We found ${v} equals ${say(x)}, and checked it.`, `${input}q`)
  return lesson(`Solve ${input}`, [board(`Solve for ${v}`, lines), board('Check it', check, practice)], asQuiz([own, practice], [`Do the same thing on both sides of the equals sign.`, `The solution is $${v} = ${ratio(c, a)}$.`, 'Check by putting the answer back in.']))
}

function quadratic(input: string, left: Node, right: Node, p: number[], v: string): Lesson {
  const [c, b, a] = p
  const D = b * b - 4 * a * c
  const std = `${polyTex(p, v)} = 0`
  const root = Math.sqrt(Math.max(0, D))
  const [x1, x2] = [(-b + root) / (2 * a), (-b - root) / (2 * a)]
  const neat = Number.isInteger(root)
  const value = (sign: 1 | -1) => (neat ? ratio(-b + sign * root, 2 * a) : show(sign > 0 ? x1 : x2))
  const start: Line[] = [
    [`This one has ${v} squared in it, so it is a quadratic equation. It can have two answers, one, or none.`, title('A quadratic equation')],
    ['Here it is.', formula('e0', `${tex(left, v)} = ${tex(right, v)}`, 'black')],
  ]
  if (!sameTex(`${tex(left, v)} = ${tex(right, v)}`, std)) start.push(['First bring everything to one side, so that the other side is zero.', formula('e1', std)])
  start.push(
    [`Now read off three numbers. The one before ${v} squared is a.`, write('a', `a = ${show(a)}`, 'blue')],
    [`The one before ${v} is b, with its sign.`, write('b', `b = ${show(b)}`, 'red')],
    ['And the plain number is c.', write('c', `c = ${show(c)}`, 'green')],
    ['These three numbers are all we need. Watch the signs, that is where most mistakes happen.', point('b', 'circle')],
  )
  const solve: Line[] = [
    ['There is one formula that solves every quadratic equation.', title('The quadratic formula')],
    [`Minus b, plus or minus the square root of b squared minus four a c, all over two a.`, formula('f', `${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}`)],
    ['Start with the part under the root. It tells us how many answers there are.', point('f', 'underline')],
    ['Put in our numbers.', formula('d', `b^2 - 4ac = ${show(b * b)} ${4 * a * c < 0 ? '+' : '-'} ${show(Math.abs(4 * a * c))} = ${show(D)}`, 'black')],
  ]
  if (D < 0) solve.push([`It is negative, and no real number has a negative square. So there is no real solution.`, write('no', 'No real solution', 'red')], ['The graph will show us why.', point('no', 'underline')])
  else if (D === 0) solve.push(['It is exactly zero, so plus or minus nothing: there is just one answer.', formula('x1', `${v} = ${ratio(-b, 2 * a)}`, 'green')], ['One answer only. Let me tick it.', point('x1', 'tick', 'green')])
  else
    solve.push(
      [`It is positive, so there are two answers. ${neat ? `Its root is ${show(root)}.` : ''}`, formula('d2', `\\sqrt{${show(D)}} ${neat ? '=' : '\\approx'} ${show(root)}`, 'black')],
      ['Take the plus first.', formula('x1', `${v}_1 ${neat ? '=' : '\\approx'} ${value(1)}`, 'green')],
      ['Then the minus.', formula('x2', `${v}_2 ${neat ? '=' : '\\approx'} ${value(-1)}`, 'green')],
      ['There they are, both answers.', point('x2', 'tick', 'green')],
    )
  const mid = -b / (2 * a)
  const reach = Math.max(2.5, (Math.abs(x1 - x2) / 2) * 1.9)
  const expr = `${show(a)}*x^2+(${show(b)})*x+(${show(c)})`
  const see: Line[] = [
    ['Let me show you what this looks like as a picture.', title('See it on the graph')],
    [`This is the curve of the left side. It is called a parabola, and it opens ${a > 0 ? 'upwards, like a cup' : 'downwards, like a hill'}.`, plot('g', [expr], [Number((mid - reach).toFixed(2)), Number((mid + reach).toFixed(2))])],
    [
      D < 0 ? 'It never touches the horizontal axis, so there is nowhere the value is zero. That is why there is no answer.' : D === 0 ? 'It touches the horizontal axis at exactly one point. That is our one answer.' : 'It crosses the horizontal axis twice. Those two crossings are our two answers.',
      write('n1', D < 0 ? '- Never touches zero' : D === 0 ? `- Touches zero at ${show(x1)}` : `- Zero at ${show(x2)} and ${show(x1)}`, 'red'),
    ],
    ['So solving the equation simply means finding where the curve is at height zero.', write('n2', '- Solution = where the curve is zero')],
    ['Keep that picture in your head, and quadratics are not scary at all.', point('n2', 'highlight')],
  ]
  const sample = numberCheck('Your turn. What is the positive answer of $x^2 - 9 = 0$?', 3, [9, 4.5, -3], 'Three squared is nine, so x is three. Minus three also works, but it is not positive.', input)
  const count = (['No real solution', 'Exactly one', 'Two'] as const)[D < 0 ? 0 : D === 0 ? 1 : 2]
  const options = ['No real solution', 'Exactly one', 'Two']
  const how: Check = { ask: `The part under the root is ${show(D)}. How many real answers are there?`, options, answer: options.indexOf(count), why: D < 0 ? 'A negative number has no real square root.' : D === 0 ? 'Plus or minus zero gives the same answer.' : 'A positive number under the root gives one answer with plus and one with minus.' }
  return lesson(
    `Solve ${input}`,
    [board('A quadratic equation', start), board('The quadratic formula', solve, how), board('See it on the graph', see, sample)],
    asQuiz([how, sample, numberCheck('Which number is b in our equation?', b, [a, c, -b, b + 1], 'b is the number before the plain variable, with its sign.', `${input}b`)], [
      `The quadratic formula is $${v} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$.`,
      'The part under the root tells how many answers there are.',
      'The answers are where the curve crosses the horizontal axis.',
    ]),
  )
}

const plotable = (n: Node): string => {
  switch (n.k) {
    case 'num':
      return `(${n.v})`
    case 'const':
      return n.name
    case 'x':
      return 'x'
    case 'neg':
      return `(-${plotable(n.a)})`
    case 'call':
      return `${n.fn}(${plotable(n.a)})`
    case 'bin':
      return `(${plotable(n.a)}${n.op}${plotable(n.b)})`
  }
}

function derivativeLesson(input: string, f: Node): Lesson {
  const rules: Rule[] = []
  const d = simplify(derive(f, rules))
  const pieces = rules.filter((r) => !same(r.f, f)).slice(0, 4)
  const whole = rules.find((r) => same(r.f, f))
  const range: [number, number] = [-4, 4]
  const slope = [1, 2, 0].find((x) => isFinite(evaluate(f, x)) && isFinite(evaluate(d, x)))
  const work: Line[] = [
    ['Here is our function.', title('Find the derivative')],
    ['Let me write it down first.', formula('f', `f(x) = ${tex(f)}`, 'black')],
  ]
  if (pieces.length) work.push(['It is easier piece by piece. Take the small pieces first.'])
  pieces.forEach((r, i) => work.push([r.say, formula(`p${i}`, `\\left(${tex(r.f)}\\right)' = ${tex(r.d)}`)]))
  work.push([whole ? whole.say : 'Now add the pieces up, and we have the derivative.', formula('d', `f'(x) = ${tex(d)}`, 'green')], ['This is our answer.', point('d', 'circle')])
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
  if (slope !== undefined) meaning.push([`For example, at x equals ${slope} the slope is about ${say(Number(evaluate(d, slope).toPrecision(3)))}.`, formula('m2', `f'(${slope}) ${Number.isInteger(evaluate(d, slope)) ? '=' : '\\approx'} ${show(Number(evaluate(d, slope).toPrecision(3)))}`)], ['So right there, a small step to the right changes the height by about that many times the step.', point('m2', 'underline')])
  const options = ['$3x^2$', '$x^2$', '$3x$', '$x^4$']
  const power = mix({ ask: 'Your turn. What is the derivative of $x^3$?', options, answer: 0, why: 'Bring the three down in front, and lower the power by one: three x squared.' })
  const flat = ['0', '1', 'It is undefined', 'As large as possible']
  const top = mix({ ask: 'What is the derivative at the very top of a smooth hill?', options: flat, answer: 0, why: 'At the top the curve is flat for a moment, so its slope is zero.' })
  return lesson(input, [board('What is a derivative?', first, top), board('Find the derivative', work, power), board('What it tells us', meaning)], asQuiz([top, power, mix({ ask: 'The derivative is negative. What is the curve doing?', options: ['Going down', 'Going up', 'Staying flat', 'Crossing zero'], answer: 0, why: 'A negative slope means downhill.' })], ['The derivative is the steepness of a curve.', `The answer is $f'(x) = ${tex(d)}$.`, 'Where the derivative is zero, the curve is flat.']))
}

function graphLesson(input: string, f: Node): Lesson {
  const y0 = evaluate(f, 0)
  const zeros: number[] = []
  for (let i = -500; i < 500; i++) {
    const [a, b] = [i / 100, (i + 1) / 100]
    const [fa, fb] = [evaluate(f, a), evaluate(f, b)]
    if (Math.abs(fa) < 1e-9) zeros.push(a)
    else if (fa * fb < 0 && Math.abs(fa - fb) < 5) zeros.push(Number((a - (fa * (b - a)) / (fb - fa)).toFixed(2)))
  }
  const sample = [-2, -1, 1, 2].filter((x) => isFinite(evaluate(f, x))).slice(-2)
  const lines: Line[] = [
    ["Let's draw this function and read what it tells us.", title('Draw the graph')],
    ['Here is the rule: you put in x, and it gives you a height.', formula('f', `y = ${tex(f)}`, 'black')],
    ...sample.map((x): Line => [`For example, put in ${say(x)}, and you get ${say(Number(evaluate(f, x).toPrecision(3)))}.`, write(`s${x + 5}`, `x = ${x} gives y = ${show(Number(evaluate(f, x).toPrecision(3)))}`, 'blue')]),
    ['Do that for every x, join the dots, and this is the curve.', plot('g', [plotable(f)], [-5, 5])],
  ]
  if (isFinite(y0)) lines.push([`At x equals zero the height is ${say(Number(y0.toPrecision(3)))}. That is where it crosses the vertical axis.`, write('y0', `- Start: y = ${show(Number(y0.toPrecision(3)))} at x = 0`, 'green')])
  lines.push(
    zeros.length
      ? [`It is at height zero ${zeros.length === 1 ? 'once' : `${zeros.length} times`} in this window.`, write('z', `- Zero at x = ${zeros.slice(0, 3).map(show).join(', ')}${zeros.length > 3 ? '...' : ''}`, 'red')]
      : ['It never reaches height zero in this window.', write('z', '- Never zero here', 'red')],
    ['Those are the two things to look for first in any graph.', point('z', 'underline')],
  )
  return lesson(input, [board('Draw the graph', lines)], asQuiz([], [`The function is $y = ${tex(f)}$.`, 'Look first at where a graph crosses the two axes.']))
}

/** Works a sum out one operation at a time, in the right order. */
function sumLesson(input: string, tree: Node): Lesson | null {
  const steps: { say: string; tex: string }[] = []
  const NAMES = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by', '^': 'to the power' } as const
  let now = tree
  const reduce = (n: Node): Node | null => {
    if (n.k === 'neg') {
      const a = reduce(n.a)
      return a ? { k: 'neg', a } : null
    }
    if (n.k !== 'bin') return null
    // Highest first: deepest brackets and powers, then times and divide, then plus and minus, left to right.
    const depth = (m: Node): number => (m.k === 'bin' ? LEVEL[m.op] : 0)
    const kids = [n.a, n.b].map((m, i) => ({ i, m })).filter((k) => k.m.k === 'bin' || k.m.k === 'neg')
    kids.sort((a, b) => depth(b.m) - depth(a.m) || a.i - b.i)
    for (const { i, m } of kids) {
      const r = reduce(m)
      if (r) return i ? { ...n, b: r } : { ...n, a: r }
    }
    const [a, b] = [evaluate(n.a, 0), evaluate(n.b, 0)]
    const v = evaluate(n, 0)
    steps.push({ say: `${say(a)} ${NAMES[n.op]} ${say(b)} is ${say(v)}.`, tex: '' })
    return num(v)
  }
  for (let i = 0; i < 8; i++) {
    const next = reduce(now)
    if (!next) break
    now = next
    steps[steps.length - 1].tex = tex(now)
  }
  const total = evaluate(tree, 0)
  if (!steps.length || !isFinite(total)) return null
  const lines: Line[] = [
    ["Let's work this out one step at a time.", title('Step by step')],
    ['Here is the sum.', formula('s', tex(tree), 'black')],
  ]
  if (steps.length > 1) lines.push(['The order matters: brackets first, then powers, then times and divide, and plus and minus last.', point('s', 'underline')])
  steps.slice(0, 6).forEach((s, i) => lines.push([s.say, formula(`q${i}`, `= ${s.tex}`)]))
  if (steps.length > 6) lines.push(['And so on, until one number is left.', formula('end', `= ${show(total)}`)])
  lines.push(['And that is the answer.', point(steps.length > 6 ? 'end' : `q${steps.length - 1}`, 'circle', 'green')])
  const order = numberCheck('Your turn. What is $2 + 3 \\cdot 4$?', 14, [20, 24, 9], 'Times comes before plus: three times four is twelve, plus two is fourteen.', input)
  return lesson(input, [board('Step by step', lines, order)], asQuiz([order], ['Brackets, then powers, then times and divide, then plus and minus.', `The answer is $${show(total)}$.`]))
}

/** A worked lesson when the topic is a maths problem; null when it is anything else. */
export function solve(topic: string): Lesson | null {
  let s = topic
    .trim()
    .replace(/[?.!]+$/, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s+of\s+/i, '$1/100*')
    .replace(/√\s*(\d+|\([^)]*\))/g, 'sqrt($1)')
  try {
    const d = s.match(/^(?:(?:find|what is|calculate|compute)\s+)?(?:the\s+)?(?:derivative of|differentiate|d\/dx(?:\s+of)?)\s+(.+)$/i)
    if (d) return derivativeLesson(`Derivative of ${d[1]}`, parse(d[1]))
    const g = s.match(/^(?:plot|graph|draw|sketch)\s+(?:the\s+)?(?:graph\s+of\s+|function\s+)?((?:y\s*=|f\(x\)\s*=)?.*x.*)$/i)
    if (g) {
      const f = parse(g[1])
      return hasX(f) ? graphLesson(`Graph of ${g[1]}`, f) : null
    }
    s = s.replace(/^(?:please\s+)?(?:solve|calculate|compute|evaluate|work out|what is|how much is|find x(?: if| when| in)?)\s*:?\s+(?:for\s+[a-z]\s*:?\s+)?/i, '')
    const sides = s.split('=')
    if (sides.length === 2 && sides.every((x) => x.trim())) {
      // Any single letter may be the unknown.
      const letters = [...new Set(s.replace(/sqrt|sin|cos|tan|ln|log|exp|pi/gi, '').match(/[a-z]/gi) ?? [])]
      if (letters.length !== 1) return null
      const v = letters[0]
      const plain = v.toLowerCase() === 'x' ? sides : sides.map((x) => x.replaceAll(v, 'x'))
      const [l, r] = plain.map(parse)
      const [pl, pr] = [polynomial(l), polynomial(r)]
      if (!pl || !pr) return null
      const p = polynomial(bin('-', l, r))
      if (!p) return null
      if (p.length === 2 && pl.length <= 2 && pr.length <= 2) return linear(s, l, r, pl, pr, v)
      if (p.length === 3) return quadratic(s, l, r, p, v)
      return null
    }
    // A plain sum. "9/11" and "1914-1918" are topics, not sums.
    if (/^[\d\s.+\-*/^()]+$/.test(s) && /\d\s*[+\-*/^]\s*[\d(-]/.test(s) && !/^\d+\s*\/\s*\d+$/.test(s) && !/^\d{4}\s*-\s*\d{2,4}$/.test(s) && !/\d-\d+-\d/.test(s)) return sumLesson(s, parse(s))
  } catch {
    return null
  }
  return null
}
