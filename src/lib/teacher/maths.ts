import { bin, equals, fraction, hasX, isNum, num, show, X } from '../algebra'
import { evaluate, type Node } from '../expr'
import type { Action, Lesson, MarkerColor, MarkKind, Page, Quiz } from '../schema'
import { formula, point, title, write, type Check, type Line } from './beats'
import { seeded, shuffled } from './text'

/** What the maths lessons share: polynomials, writing out steps, and practice questions. */

const TINY = 1e-12
const trim = (p: number[]) => {
  while (p.length > 1 && Math.abs(p[p.length - 1]) < TINY) p.pop()
  return p
}
export function times(p: number[], q: number[]): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0)
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)))
  return out
}
const plus = (p: number[], q: number[], sign = 1) => Array.from({ length: Math.max(p.length, q.length) }, (_, i) => (p[i] ?? 0) + sign * (q[i] ?? 0))

/** The expression as one polynomial over another, lowest power first; null when it is not one (or above degree 8). */
export function rational(n: Node): [number[], number[]] | null {
  if (!hasX(n)) {
    const v = evaluate(n, 0)
    return isFinite(v) ? [[v], [1]] : null
  }
  if (n.k === 'x') return [[0, 1], [1]]
  if (n.k === 'neg') {
    const a = rational(n.a)
    return a && [a[0].map((v) => -v), a[1]]
  }
  if (n.k !== 'bin') return null
  const a = rational(n.a)
  if (!a) return null
  if (n.op === '^') {
    if (!isNum(n.b) || !Number.isInteger(n.b.v) || Math.abs(n.b.v) > 8) return null
    let [top, bottom]: [number[], number[]] = [[1], [1]]
    for (let i = 0; i < Math.abs(n.b.v); i++) [top, bottom] = [times(top, a[0]), times(bottom, a[1])]
    return top.length > 9 || bottom.length > 9 ? null : n.b.v < 0 ? [bottom, top] : [top, bottom]
  }
  const b = rational(n.b)
  if (!b) return null
  let out: [number[], number[]]
  if (n.op === '*') out = [times(a[0], b[0]), times(a[1], b[1])]
  else if (n.op === '/') {
    if (b[0].every((v) => !v)) return null
    out = [times(a[0], b[1]), times(a[1], b[0])]
  } else {
    const sign = n.op === '+' ? 1 : -1
    out = JSON.stringify(a[1]) === JSON.stringify(b[1]) ? [plus(a[0], b[0], sign), a[1]] : [plus(times(a[0], b[1]), times(b[0], a[1]), sign), times(a[1], b[1])]
  }
  const [top, bottom] = [trim(out[0]), trim(out[1])]
  if (![...top, ...bottom].every(isFinite) || top.length > 9 || bottom.length > 9) return null
  return bottom.length === 1 ? [top.map((v) => v / bottom[0]), [1]] : [top, bottom]
}

/** The coefficients of a polynomial, lowest power first; null when it is not one. */
export function polynomial(n: Node): number[] | null {
  const r = rational(n)
  return r && r[1].length === 1 ? r[0] : null
}

export const valueAt = (p: number[], x: number) => p.reduceRight((sum, c) => sum * x + c, 0)

/** Snaps 1.9999999 to 2 and 0.3333333 to one third. */
export function neat(x: number): number {
  const d = Math.round(x * 5040) / 5040
  const f = fraction(d)
  return f && f[1] <= 60 && Math.abs(d - x) < 1e-7 ? f[0] / f[1] : x
}

/** Every real number where the polynomial is zero, smallest first. */
export function realRoots(p: number[]): number[] {
  if (p.length < 2) return []
  if (p.length === 2) return [neat(-p[0] / p[1])]
  // Between two turning points a curve crosses zero at most once.
  const turns = realRoots(p.slice(1).map((c, i) => c * (i + 1)))
  const far = 1 + Math.max(...p.slice(0, -1).map((c) => Math.abs(c / p[p.length - 1])))
  const size = Math.max(...p.map(Math.abs))
  const stops = [-far, ...turns, far]
  const found: number[] = []
  const add = (x: number) => {
    if (!found.some((f) => Math.abs(f - x) < 1e-6)) found.push(x)
  }
  stops.forEach((x, i) => {
    if (Math.abs(valueAt(p, x)) < 1e-9 * size) return add(neat(x))
    if (!i) return
    let [a, b] = [stops[i - 1], x]
    if (Math.abs(valueAt(p, a)) < 1e-9 * size || valueAt(p, a) * valueAt(p, b) > 0) return
    for (let k = 0; k < 200; k++) {
      const m = (a + b) / 2
      if (valueAt(p, a) * valueAt(p, m) <= 0) b = m
      else a = m
    }
    add(neat((a + b) / 2))
  })
  return found.sort((a, b) => a - b)
}

/** Where any function crosses zero between -reach and reach. */
export function crossings(f: (x: number) => number, reach: number): number[] {
  const found: number[] = []
  const add = (x: number) => {
    if (!found.length || x - found[found.length - 1] > 1e-6) found.push(neat(x))
  }
  for (let i = -reach * 100; i <= reach * 100; i++) {
    let [a, b] = [i / 100, (i + 1) / 100]
    if (Math.abs(f(a)) < 1e-10) add(a)
    if (!(f(a) * f(b) < 0)) continue
    for (let k = 0; k < 60; k++) {
      const m = (a + b) / 2
      if (f(a) * f(m) <= 0) b = m
      else a = m
    }
    // A jump past zero, as in 1/x, is no answer.
    if (Math.abs(f(a)) < 1e-6) add((a + b) / 2)
  }
  return found
}

/** The polynomial divided by (x - root). */
export function without(p: number[], root: number): number[] {
  const out: number[] = []
  let carry = 0
  for (let i = p.length - 1; i > 0; i--) {
    carry = p[i] + carry * root
    out.unshift(neat(carry))
  }
  return out
}

export function polyTex(p: number[], v: string): string {
  let s = ''
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i]
    if (Math.abs(c) < TINY && p.length > 1) continue
    const size = Math.abs(c)
    const part = `${i && size === 1 ? '' : show(size)}${i ? v : ''}${i > 1 ? `^{${i}}` : ''}`
    s += s ? ` ${c < 0 ? '-' : '+'} ${part}` : `${c < 0 ? '-' : ''}${part}`
  }
  return s || '0'
}

/** A polynomial as a formula again. */
export function polyNode(p: number[]): Node {
  let out: Node | null = null
  for (let i = p.length - 1; i >= 0; i--) {
    if (Math.abs(p[i]) < TINY) continue
    const size = Math.abs(p[i])
    const power: Node | null = i ? (i > 1 ? bin('^', X, num(i)) : X) : null
    const term = power ? (size === 1 ? power : bin('*', num(size), power)) : num(size)
    if (!out) out = p[i] < 0 ? { k: 'neg', a: term } : term
    else out = bin(p[i] < 0 ? '-' : '+', out, term)
  }
  return out ?? num(0)
}

/** (x - 3), with the sign tidied; a plain x for zero. */
export const factorTex = (root: number, v: string) => (root ? `\\left(${polyTex([-root, 1], v)}\\right)` : v)

export const sameTex = (a: string, b: string) => a.replace(/\s/g, '') === b.replace(/\s/g, '')

/** Writes a worked solution line by line; ids are given out on the way. */
export class Work {
  lines: Line[]
  last = ''
  private n = 0
  constructor(opening: string, name: string) {
    this.lines = [[opening, title(name)]]
  }
  private put(say: string, make: (id: string) => Action): this {
    this.last = `w${this.n++}`
    this.lines.push([say.replace(/^minus/, 'Minus'), make(this.last)])
    return this
  }
  tex(say: string, text: string, color: MarkerColor = 'blue') {
    return this.put(say, (id) => formula(id, text, color))
  }
  note(say: string, text: string, color: MarkerColor = 'black') {
    return this.put(say, (id) => write(id, text, color))
  }
  mark(say: string, mark: MarkKind = 'circle', color: MarkerColor = 'red', target = this.last) {
    this.lines.push([say, point(target, mark, color)])
    return this
  }
  talk(say: string) {
    this.lines.push([say])
    return this
  }
}

/** "x = 2", "x ≈ 1.414" */
export const answerTex = (v: string, x: number) => `${v} ${equals(x)} ${show(x)}`

/* Questions. */

/** A question with a number as its answer, and at least three choices. */
export function numberCheck(ask: string, right: number, wrong: number[], why: string, seed: string): Check {
  const options = [show(right)]
  for (const w of [...wrong, right + 1, right - 1, right + 2, right * 2 + 1]) {
    if (options.length < 4 && isFinite(w) && !options.includes(show(w))) options.push(show(w))
  }
  return choice(ask, options.map((o) => `$${o}$`), why, seed)
}

/** A question whose first option is the right one; the order is mixed. */
export function choice(ask: string, options: string[], why: string, seed = ask): Check {
  const unique = [...new Set(options)].slice(0, 4)
  const mixed = shuffled(unique, seeded(`${seed}|${ask}`))
  return { ask, options: mixed, answer: mixed.indexOf(unique[0]), why }
}

export const lesson = (name: string, pages: Page[], quiz: Quiz): Lesson => ({ title: name, language: 'en', pages, quiz })
export function asQuiz(checks: Check[], summary: string[]): Quiz {
  const unique = checks.filter((c, i) => checks.findIndex((d) => d.ask === c.ask) === i)
  return { questions: unique.map((c) => ({ question: c.ask, options: c.options, answer: c.answer, explanation: c.why })), summary }
}

/** Whole numbers that depend on the problem, so every problem gets its own practice. */
export function dice(seed: string): (from: number, to: number) => number {
  const random = seeded(seed)
  return (from, to) => from + Math.floor(random() * (to - from + 1))
}

/** Fresh practice problems, one kind per method. */
export const practice = {
  linear(seed: string, v = 'x'): Check {
    const roll = dice(`${seed}linear`)
    const [a, b, x] = [roll(2, 6), roll(1, 9), roll(2, 7)]
    return numberCheck(`Your turn. Solve $${a}${v} + ${b} = ${a * x + b}$`, x, [x + b, a * x, -x, x + 1], `Subtract ${b} on both sides, then divide by ${a}. That gives ${x}.`, seed)
  },
  sum(seed: string): Check {
    const roll = dice(`${seed}sum`)
    const [a, b, c] = [roll(2, 9), roll(2, 6), roll(3, 7)]
    return numberCheck(`Your turn. What is $${a} + ${b} \\cdot ${c}$?`, a + b * c, [(a + b) * c, a + b + c, a * b + c], `Times comes before plus: ${b} times ${c} is ${b * c}, plus ${a} is ${a + b * c}.`, seed)
  },
  fractions(seed: string): Check {
    const roll = dice(`${seed}fractions`)
    const d = roll(3, 6)
    return numberCheck(`Your turn. What is $\\frac{1}{${d}} + \\frac{1}{${2 * d}}$?`, 3 / (2 * d), [2 / (3 * d), 1 / (3 * d), 2 / d], `Over ${2 * d} that is 2 parts plus 1 part, so 3 parts out of ${2 * d}.`, seed)
  },
  quadratic(seed: string, avoid = ''): Check {
    const roll = dice(`${seed}quadratic`)
    for (;;) {
      const p = roll(1, 5)
      const q = p + roll(1, 4)
      const equation = polyTex([p * q, -(p + q), 1], 'x')
      if (sameTex(equation, avoid)) continue
      const pair = (a: number, b: number) => `$${a}$ and $${b}$`
      return choice(`Your turn. What are the two answers of $${equation} = 0$?`, [pair(p, q), pair(-q, -p), pair(p - 1, q + 1), pair(-p, q)], `They must add up to ${p + q} and multiply to ${p * q}. That is ${p} and ${q}.`, seed)
    }
  },
  power(seed: string, n: number, avoid = NaN): Check {
    const roll = dice(`${seed}power`)
    let x = roll(n === 2 ? 3 : 2, 5)
    if (x === avoid) x++
    const k = x ** n
    return n % 2
      ? numberCheck(`Your turn. Solve $x^{${n}} = ${k}$`, x, [k / n, -x, x + 1], `${x} to the power ${n} is ${k}. With an odd power there is only one answer.`, seed)
      : choice(`Your turn. Solve $x^{${n}} = ${k}$`, [`$x = ${x}$ or $x = -${x}$`, `$x = ${x}$ only`, `$x = ${k / n}$`, 'No real solution'], `Both ${x} and minus ${x} give ${k}, because an even power removes the minus.`, seed)
  },
  derivative(seed: string, avoid: string): Check {
    const roll = dice(`${seed}derivative`)
    let [c, n] = [roll(2, 5), roll(3, 6)]
    if (sameTex(polyTex([...new Array<number>(n).fill(0), c], 'x'), avoid)) n++
    if (c === n) c++
    return choice(`Your turn. What is the derivative of $${c}x^{${n}}$?`, [`$${c * n}x^{${n - 1}}$`, `$${c}x^{${n - 1}}$`, `$${c * n}x^{${n}}$`, `$${n}x^{${n - 1}}$`], `Bring the ${n} down and multiply by the ${c}, then lower the power by one.`, seed)
  },
  integral(seed: string): Check {
    const roll = dice(`${seed}integral`)
    const n = roll(3, 6)
    return choice(`Your turn. What is the integral of $x^{${n}}$?`, [`$\\frac{x^{${n + 1}}}{${n + 1}} + C$`, `$${n}x^{${n - 1}} + C$`, `$x^{${n + 1}} + C$`, `$\\frac{x^{${n}}}{${n}} + C$`], `Raise the power to ${n + 1}, then divide by ${n + 1}.`, seed)
  },
}
