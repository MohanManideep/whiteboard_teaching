/** Small diagrams drawn by rule, inside a 400 by 300 box. Each entry of the result is drawn in its own beat. */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const svg = (body: string) => `<svg viewBox="0 0 400 300">${body}</svg>`

/** Breaks a label over at most two lines. */
export function wrap(label: string, max: number): string[] {
  if (label.length <= max) return [label]
  const parts = label.split(' ')
  let first = ''
  while (parts.length && `${first} ${parts[0]}`.trim().length <= max) first = `${first} ${parts.shift()}`.trim()
  if (!first) return [label.slice(0, max)]
  let second = ''
  while (parts.length && `${second} ${parts[0]}`.trim().length <= max) second = `${second} ${parts.shift()}`.trim()
  return second ? [first, second] : [first]
}

function label(x: number, y: number, text: string, max: number, opts: { size?: number; color?: string; anchor?: string; id?: string } = {}): string {
  const size = opts.size ?? 19
  const lines = wrap(text, max)
  const top = y - ((lines.length - 1) * size) / 2 + size * 0.32
  const inner = lines
    .map((l, i) => `<text x="${x}" y="${(top + i * size).toFixed(1)}" font-size="${size}" text-anchor="${opts.anchor ?? 'middle'}" fill="${opts.color ?? 'black'}">${esc(l)}</text>`)
    .join('')
  return opts.id ? `<g id="${opts.id}">${inner}</g>` : inner
}

/** The idea in the middle with its key terms around it. */
export function mindMap(center: string, around: string[]): string[] {
  const spots = [
    [88, 52],
    [312, 52],
    [88, 250],
    [312, 250],
  ]
  const lines = [
    [160, 122, 116, 76],
    [240, 122, 284, 76],
    [160, 178, 116, 226],
    [240, 178, 284, 226],
  ]
  return [
    svg(`<ellipse cx="200" cy="150" rx="86" ry="36" stroke="blue" stroke-width="3" fill="none"/>${label(200, 150, center, 17, { size: 21, color: 'blue', id: 'center' })}`),
    ...around.slice(0, 4).map((t, i) => {
      const [x1, y1, x2, y2] = lines[i]
      return svg(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="black" stroke-width="2"/>${label(spots[i][0], spots[i][1], t, 18, { id: `k${i + 1}` })}`)
    }),
  ]
}

/** Steps in order, from top to bottom. */
export function flow(steps: string[]): string[] {
  const n = Math.min(5, steps.length)
  const gap = 300 / n
  const h = Math.min(46, gap - 18)
  return steps.slice(0, n).map((s, i) => {
    const y = i * gap + (gap - h) / 2
    const arrow = i ? `<line x1="200" y1="${(y - (gap - h) + 1).toFixed(0)}" x2="200" y2="${(y - 3).toFixed(0)}" stroke="blue" stroke-width="2.5" marker-end="url(#arrow)"/>` : ''
    return svg(`${arrow}<rect x="50" y="${y.toFixed(0)}" width="300" height="${h.toFixed(0)}" rx="9" stroke="black" stroke-width="2.5" fill="none" id="s${i + 1}"/>${label(200, y + h / 2, `${i + 1}. ${s}`, 34, { size: h < 36 ? 17 : 19 })}`)
  })
}

/** Dates down a line. */
export function timeline(events: { when: string; what: string }[]): string[] {
  const n = Math.min(5, events.length)
  const gap = 270 / n
  return events.slice(0, n).map((e, i) => {
    const y = 15 + gap * (i + 0.5)
    const line = i === 0 ? `<line x1="96" y1="8" x2="96" y2="292" stroke="black" stroke-width="2.5"/>` : ''
    return svg(
      `${line}<circle cx="96" cy="${y}" r="6" stroke="red" fill="red" stroke-width="2"/>${label(80, y, e.when, 9, { anchor: 'end', color: 'red', size: 21 })}${label(114, y, e.what, 32, { anchor: 'start', size: 18, id: `e${i + 1}` })}`,
    )
  })
}

/** One thing and what it is made of. */
export function tree(whole: string, parts: string[]): string[] {
  const n = Math.min(5, parts.length)
  const gap = 280 / n
  return [
    svg(`<rect x="6" y="122" width="132" height="56" rx="10" stroke="blue" stroke-width="3" fill="none"/>${label(72, 150, whole, 14, { color: 'blue', size: 20, id: 'whole' })}`),
    ...parts.slice(0, n).map((p, i) => {
      const y = 10 + gap * (i + 0.5)
      return svg(`<path d="M138 150 Q170 150 188 ${y.toFixed(0)}" stroke="black" stroke-width="2" fill="none"/>${label(196, y, p, 24, { anchor: 'start', id: `p${i + 1}` })}`)
    }),
  ]
}

/** What leads to what. */
export function causeEffect(cause: string, effect: string): string {
  return svg(
    `<rect x="40" y="30" width="320" height="74" rx="12" stroke="black" stroke-width="2.5" fill="none" id="cause"/>${label(200, 67, cause, 30, { size: 21 })}` +
      `<line x1="200" y1="110" x2="200" y2="184" stroke="red" stroke-width="3.5" marker-end="url(#arrow)" id="leads"/>` +
      `<rect x="40" y="196" width="320" height="74" rx="12" stroke="blue" stroke-width="2.5" fill="none" id="effect"/>${label(200, 233, effect, 30, { size: 21, color: 'blue' })}`,
  )
}
