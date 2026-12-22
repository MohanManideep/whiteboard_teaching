/**
 * A tiny, safe math expression compiler for plots (no eval).
 * Supports numbers, x, + - * / ^, parentheses, implicit multiplication ("2x", "3sin(x)"),
 * the functions below and the constants pi and e.
 */

const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  floor: Math.floor,
  ceil: Math.ceil,
}
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E }

type Fn = (x: number) => number
type Token = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string }

/** A parsed expression. */
export type Node =
  | { k: 'num'; v: number }
  | { k: 'const'; name: string }
  | { k: 'x' }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { k: 'call'; fn: string; a: Node }

function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  const s = src.replace(/\*\*/g, '^').replace(/π/g, 'pi').replace(/·|×/g, '*').replace(/−/g, '-')
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) i++
    else if (/[0-9.]/.test(c)) {
      const m = s.slice(i).match(/^\d*\.?\d+(e[+-]?\d+)?/i)!
      tokens.push({ t: 'num', v: parseFloat(m[0]) })
      i += m[0].length
    } else if (/[a-z]/i.test(c)) {
      const m = s.slice(i).match(/^[a-z]+/i)![0].toLowerCase()
      // Split names like "xsin" or "pix" into known parts.
      let rest = m
      while (rest) {
        const known = [...Object.keys(FUNCS), ...Object.keys(CONSTS), 'x'].sort((a, b) => b.length - a.length).find((k) => rest.startsWith(k))
        if (!known) throw new Error(`Unknown name "${rest}"`)
        tokens.push({ t: 'id', v: known })
        rest = rest.slice(known.length)
      }
      i += m.length
    } else if ('+-*/^()'.includes(c)) {
      tokens.push({ t: 'op', v: c })
      i++
    } else throw new Error(`Unexpected "${c}"`)
  }
  return tokens
}

export function parse(src: string): Node {
  // Accept "y = ..." or "f(x) = ...".
  const body = src.includes('=') ? src.slice(src.lastIndexOf('=') + 1) : src
  const tokens = tokenize(body)
  let pos = 0
  const peek = () => tokens[pos]
  const isOp = (v: string) => peek()?.t === 'op' && peek()!.v === v

  const startsPrimary = () => {
    const t = peek()
    return !!t && (t.t === 'num' || t.t === 'id' || (t.t === 'op' && t.v === '('))
  }

  function expr(): Node {
    let left = term()
    while (isOp('+') || isOp('-')) {
      const op = tokens[pos++].v as '+' | '-'
      left = { k: 'bin', op, a: left, b: term() }
    }
    return left
  }
  function term(): Node {
    let left = unary()
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = tokens[pos++].v as '*' | '/'
        left = { k: 'bin', op, a: left, b: unary() }
      } else if (startsPrimary()) left = { k: 'bin', op: '*', a: left, b: power() }
      else return left
    }
  }
  function unary(): Node {
    if (isOp('-')) {
      pos++
      return { k: 'neg', a: unary() }
    }
    if (isOp('+')) {
      pos++
      return unary()
    }
    return power()
  }
  function power(): Node {
    const base = primary()
    if (isOp('^')) {
      pos++
      return { k: 'bin', op: '^', a: base, b: unary() }
    }
    return base
  }
  function primary(): Node {
    const t = tokens[pos++]
    if (!t) throw new Error('Incomplete expression')
    if (t.t === 'num') return { k: 'num', v: t.v }
    if (t.t === 'op' && t.v === '(') {
      const inner = expr()
      if (!isOp(')')) throw new Error('Missing )')
      pos++
      return inner
    }
    if (t.t === 'id') {
      if (t.v === 'x') return { k: 'x' }
      if (t.v in CONSTS) return { k: 'const', name: t.v }
      return { k: 'call', fn: t.v, a: isOp('(') ? primary() : power() }
    }
    throw new Error(`Unexpected "${t.v}"`)
  }

  const tree = expr()
  if (pos < tokens.length) throw new Error('Could not read the whole expression')
  return tree
}

export function evaluate(n: Node, x: number): number {
  switch (n.k) {
    case 'num':
      return n.v
    case 'const':
      return CONSTS[n.name]
    case 'x':
      return x
    case 'neg':
      return -evaluate(n.a, x)
    case 'call':
      return FUNCS[n.fn](evaluate(n.a, x))
    case 'bin': {
      const a = evaluate(n.a, x)
      const b = evaluate(n.b, x)
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : Math.pow(a, b)
    }
  }
}

export function compile(src: string): Fn {
  const tree = parse(src)
  return (x) => evaluate(tree, x)
}
