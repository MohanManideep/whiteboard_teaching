import { evaluate, parse, type Node } from './expr'

/** Working with formulas: tidying them up, and writing them the way they are written on a board. */

export const num = (v: number): Node => ({ k: 'num', v })
export const X: Node = { k: 'x' }
export const bin = (op: '+' | '-' | '*' | '/' | '^', a: Node, b: Node): Node => ({ k: 'bin', op, a, b })
export const call = (fn: string, a: Node): Node => ({ k: 'call', fn, a })
export const isNum = (n: Node): n is { k: 'num'; v: number } => n.k === 'num'
const is = (n: Node, v: number): boolean => n.k === 'num' && n.v === v
export const hasX = (n: Node): boolean => n.k === 'x' || (n.k === 'neg' && hasX(n.a)) || (n.k === 'call' && hasX(n.a)) || (n.k === 'bin' && (hasX(n.a) || hasX(n.b)))
export const same = (a: Node, b: Node) => JSON.stringify(a) === JSON.stringify(b)

/** Whether answers are shown as decimals: only when the learner wrote decimals. */
let decimals = false
export const setDecimals = (yes: boolean) => {
  decimals = yes
}

/** The fraction a number stands for, as [top, bottom]; null when it is not a simple one. */
export function fraction(v: number): [number, number] | null {
  if (!isFinite(v) || Math.abs(v) > 1e6) return null
  for (let d = 1; d <= 999; d++) {
    const n = Math.round(v * d)
    if (Math.abs(v * d - n) < 1e-9 * Math.max(1, Math.abs(v * d)) && (n || Math.abs(v) < 1e-12)) return [n, d]
  }
  return null
}

/** 1/4 stops as a decimal, 1/3 never does. */
function stops(d: number): boolean {
  let rest = d
  while (rest % 2 === 0) rest /= 2
  while (rest % 5 === 0) rest /= 5
  return rest === 1
}

const huge = (v: number) => Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-4 && Math.abs(v) > 1e-12)
/** A very large or small number as 1.27 times 10 to a power. */
function science(v: number): [string, string] {
  const [m, e] = v.toExponential(3).split('e')
  return [String(Number(m)), String(Number(e))]
}

/** A number in LaTeX as a plain decimal, short enough for the board. */
export function decimal(v: number): string {
  if (!isFinite(v)) return '\\infty'
  if (Math.abs(v) <= 1e-12) return '0'
  if (huge(v)) return `${science(v)[0]} \\cdot 10^{${science(v)[1]}}`
  if (Number.isInteger(v)) return String(v)
  return String(Number(v.toFixed(Math.abs(v) < 0.1 ? 5 : 3)))
}

/** True when the number can be written without rounding. */
export const exact = (v: number): boolean => (Number.isInteger(v) && Math.abs(v) < 1e15) || !!fraction(v)
export const equals = (v: number): string => (exact(v) ? '=' : '\\approx')

/** A number in LaTeX: whole, a tidy fraction, or a decimal. */
export function show(v: number): string {
  const f = fraction(v)
  if (!f || f[1] === 1) return decimal(f ? f[0] : v)
  if (decimals && stops(f[1])) return String(Number(v.toPrecision(10)))
  return `${f[0] < 0 ? '-' : ''}\\frac{${Math.abs(f[0])}}{${f[1]}}`
}

/** The same number for a note on the board, where LaTeX needs dollar signs. */
export const noted = (v: number): string => (show(v).includes('\\') ? `$${show(v)}$` : show(v))

/** The same number in words a voice can read. */
export function say(v: number): string {
  const text = huge(v) ? `about ${science(v)[0]} times 10 to the power ${science(v)[1]}` : show(v).replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1 over $2')
  return text.replace(/-/g, 'minus ')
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
    if (isFinite(v) && (n.op === '+' || n.op === '-' || n.op === '*' || exact(v))) return num(v)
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
      if (isNum(a) && b.k === 'bin' && b.op === '/' && isNum(b.b)) return simplify(bin('/', bin('*', a, b.a), b.b))
      if (b.k === 'bin' && b.op === '*' && isNum(b.a)) return simplify(bin('*', isNum(a) ? num(a.v * b.a.v) : bin('*', b.a, a), b.b))
      break
    case '/':
      if (is(a, 0)) return num(0)
      if (is(b, 1)) return a
      if (a.k === 'neg') return simplify({ k: 'neg', a: bin('/', a.a, b) })
      if (same(a, b)) return num(1)
      if (isNum(b) && a.k === 'bin' && a.op === '*' && isNum(a.a)) {
        const f = fraction(a.a.v / b.v)
        if (f && f[1] !== b.v) return simplify(bin('/', bin('*', num(f[0]), a.b), num(f[1])))
      }
      break
    case '^':
      if (is(b, 1)) return a
      if (is(b, 0)) return num(1)
      break
  }
  return bin(n.op, a, b)
}

export const LEVEL = { '+': 1, '-': 1, '*': 2, '/': 3, '^': 4 } as const
const FN_TEX: Record<string, string> = { sin: '\\sin', cos: '\\cos', tan: '\\tan', asin: '\\arcsin', acos: '\\arccos', atan: '\\arctan', sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', ln: '\\ln', log: '\\log', exp: '\\exp' }

/** 30 degrees is stored as 30 * pi / 180. */
export const isDegrees = (n: Node): n is { k: 'bin'; op: '/'; a: { k: 'bin'; op: '*'; a: Node; b: Node }; b: Node } =>
  n.k === 'bin' && n.op === '/' && is(n.b, 180) && n.a.k === 'bin' && n.a.op === '*' && n.a.b.k === 'const' && n.a.b.name === 'pi'

export function tex(n: Node, v = 'x'): string {
  const go = (m: Node): string => tex(m, v)
  const wrapIf = (m: Node, yes: boolean) => (yes ? `\\left(${go(m)}\\right)` : go(m))
  const level = (m: Node) => {
    if (m.k === 'bin') return LEVEL[m.op]
    if (m.k === 'neg' || (m.k === 'num' && m.v < 0)) return 1
    return m.k === 'num' && show(m.v).includes('\\') ? 3 : 5
  }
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
      if (n.fn === '!') return `${wrapIf(n.a, level(n.a) < 5)}!`
      if (n.fn === 'exp') return `e^{${go(n.a)}}`
      return n.a.k === 'x' ? `${FN_TEX[n.fn] ?? `\\mathrm{${n.fn}}`} ${v}` : `${FN_TEX[n.fn] ?? `\\mathrm{${n.fn}}`}\\left(${go(n.a)}\\right)`
    case 'bin':
      if (isDegrees(n)) return `${go(n.a.a)}^\\circ`
      if (n.op === '/') return `\\frac{${go(n.a)}}{${go(n.b)}}`
      if (n.op === '^') return `${wrapIf(n.a, level(n.a) < 5 || n.a.k === 'call')}^{${go(n.b)}}`
      if (n.op === '*') {
        const digit = n.b.k === 'num' || (n.b.k === 'bin' && /^[\d-]/.test(go(n.b)) && n.b.op !== '/') || (isNum(n.a) && !hasX(n.b) && n.b.k !== 'const') || (n.a.k === 'call' && n.a.a.k === 'x' && n.b.k !== 'call')
        return `${wrapIf(n.a, level(n.a) < 2)}${digit ? ' \\cdot ' : ' '}${wrapIf(n.b, level(n.b) < 2)}`
      }
      return `${go(n.a)} ${n.op} ${wrapIf(n.b, level(n.b) < 2)}`
  }
}

/** A formula the way `compile` reads it. */
export const plotable = (n: Node): string => {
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
      return n.fn === '!' ? `(${plotable(n.a)}!)` : `${n.fn}(${plotable(n.a)})`
    case 'bin':
      return `(${plotable(n.a)}${n.op}${plotable(n.b)})`
  }
}

/** "y = ..." for the label of a graph, in LaTeX when the expression can be read. */
export function curveLabel(src: string): string {
  try {
    return `$y = ${tex(simplify(parse(src)))}$`
  } catch {
    return `y = ${src.replace(/^.*=\s*/, '')}`
  }
}

/** Turns 1/3 into one number, so that it counts as a fraction and not as a sum to do. */
export function neatTree(n: Node): Node {
  if (n.k === 'neg' || n.k === 'call') return { ...n, a: neatTree(n.a) }
  if (n.k !== 'bin' || isDegrees(n)) return n
  const [a, b] = [neatTree(n.a), neatTree(n.b)]
  // "1/2 * 3/4" is read as "1/2 * 3 / 4", but meant as two fractions.
  if (n.op === '/' && a.k === 'bin' && a.op === '*' && isNum(a.a) && !Number.isInteger(a.a.v) && isNum(a.b) && isNum(b) && fraction(a.b.v / b.v)?.[1] === b.v) return { ...a, b: num(a.b.v / b.v) }
  if (n.op === '/' && isNum(a) && isNum(b) && Number.isInteger(a.v) && Number.isInteger(b.v) && fraction(a.v / b.v)?.[1] === b.v) return num(a.v / b.v)
  return { ...n, a, b }
}
