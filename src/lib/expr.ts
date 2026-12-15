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

export function compile(src: string): Fn {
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

  function expr(): Fn {
    let left = term()
    while (isOp('+') || isOp('-')) {
      const op = tokens[pos++].v
      const l = left
      const r = term()
      left = op === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x)
    }
    return left
  }
  function term(): Fn {
    let left = unary()
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = tokens[pos++].v
        const l = left
        const r = unary()
        left = op === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x)
      } else if (startsPrimary()) {
        const l = left
        const r = power()
        left = (x) => l(x) * r(x)
      } else return left
    }
  }
  function unary(): Fn {
    if (isOp('-')) {
      pos++
      const v = unary()
      return (x) => -v(x)
    }
    if (isOp('+')) {
      pos++
      return unary()
    }
    return power()
  }
  function power(): Fn {
    const base = primary()
    if (isOp('^')) {
      pos++
      const exp = unary()
      return (x) => Math.pow(base(x), exp(x))
    }
    return base
  }
  function primary(): Fn {
    const t = tokens[pos++]
    if (!t) throw new Error('Incomplete expression')
    if (t.t === 'num') return () => t.v
    if (t.t === 'op' && t.v === '(') {
      const inner = expr()
      if (!isOp(')')) throw new Error('Missing )')
      pos++
      return inner
    }
    if (t.t === 'id') {
      if (t.v === 'x') return (x) => x
      if (t.v in CONSTS) return () => CONSTS[t.v]
      const f = FUNCS[t.v]
      const arg = isOp('(') ? primary() : power()
      return (x) => f(arg(x))
    }
    throw new Error(`Unexpected "${t.v}"`)
  }

  const fn = expr()
  if (pos < tokens.length) throw new Error('Could not read the whole expression')
  return fn
}
