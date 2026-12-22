import { bin, call, hasX, isNum, num, same, simplify, X } from './algebra'
import { evaluate, type Node } from './expr'

/** Derivatives and integrals, with the rules used on the way. */

export interface Rule {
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
      // The size bars in ln|x| make no difference to the slope.
      const u = n.fn === 'ln' && n.a.k === 'call' && n.a.fn === 'abs' ? n.a.a : n.a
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
        abs: () => bin('/', u, call('abs', u)),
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
      return rule('The power itself moves here, so we take the logarithm first. That gives this pattern.', bin('*', n, bin('+', bin('*', derive(b, rules), call('ln', a)), bin('/', bin('*', b, derive(a, rules)), a))))
    }
  }
  throw new Error('No rule for this')
}

/** The number k when the expression is k times x plus something fixed, else null. */
function steady(n: Node): number | null {
  const [a, b, c] = [0, 1, 3].map((x) => evaluate(n, x))
  return isFinite(a + b + c) && Math.abs(c - a - 3 * (b - a)) < 1e-9 && b !== a && !JSON.stringify(n).includes('call') ? b - a : null
}

/** An antiderivative (without the constant), and the rules used; throws when no simple rule fits. */
export function integrate(n: Node, rules: Rule[] = []): Node {
  const rule = (say: string, d: Node): Node => {
    const s = simplify(d)
    if (!rules.some((r) => same(r.f, n))) rules.push({ say, f: n, d: s })
    return s
  }
  if (!hasX(n)) return rule('A plain number simply picks up an x.', bin('*', n, X))
  if (n.k === 'x') return rule('The power rule backwards: raise the power by one, then divide by the new power.', bin('/', bin('^', X, num(2)), num(2)))
  if (n.k === 'neg') return simplify({ k: 'neg', a: integrate(n.a, rules) })
  if (n.k === 'bin') {
    const { op, a, b } = n
    if (op === '+' || op === '-') return simplify(bin(op, integrate(a, rules), integrate(b, rules)))
    if (op === '*' && !hasX(a)) return rule('A number in front just waits outside and multiplies.', bin('*', a, integrate(b, rules)))
    if (op === '*' && !hasX(b)) return integrate(bin('*', b, a), rules)
    if (op === '/' && !hasX(b)) return rule('Dividing by a number stays as it is.', bin('/', integrate(a, rules), b))
    if (op === '/' && !hasX(a)) {
      const k = steady(b)
      if (k !== null) return rule('One over x is special: its integral is the natural logarithm.', bin('*', simplify(bin('/', a, num(k))), call('ln', call('abs', b))))
      if (b.k === 'bin' && b.op === '^' && isNum(b.b)) return integrate(bin('*', a, bin('^', b.a, num(-b.b.v))), rules)
    }
    if (op === '^' && isNum(b)) {
      const k = steady(a)
      if (k !== null && b.v === -1) return integrate(bin('/', num(1), a), rules)
      if (k !== null) return rule('The power rule backwards: raise the power by one, then divide by the new power.', bin('/', bin('^', a, num(b.v + 1)), num((b.v + 1) * k)))
    }
    if (op === '^' && !hasX(a)) {
      const k = steady(b)
      const base = a.k === 'const' && a.name === 'e'
      if (k !== null) return rule(base ? 'e to the x is its own integral. Divide by the number in front of x, if there is one.' : 'For a number raised to x, divide by the natural logarithm of that number.', bin('/', n, base ? num(k) : bin('*', num(k), call('ln', a))))
    }
  }
  if (n.k === 'call') {
    const k = steady(n.a)
    const whole: Record<string, () => Node> = {
      sin: () => ({ k: 'neg', a: call('cos', n.a) }),
      cos: () => call('sin', n.a),
      exp: () => n,
      sinh: () => call('cosh', n.a),
      cosh: () => call('sinh', n.a),
      sqrt: () => bin('*', num(2 / 3), bin('^', n.a, num(1.5))),
    }
    if (k !== null && whole[n.fn]) return rule('This is a standard one that is worth knowing by heart. Divide by the number in front of x, if there is one.', bin('/', whole[n.fn](), num(k)))
  }
  throw new Error('No simple rule for this integral')
}
