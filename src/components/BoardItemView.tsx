import { useState } from 'react'
import type { BoardItem } from '../lib/schema'
import { useProgress } from '../lib/useProgress'
import { Plot, Sketch } from './Drawings'
import { MathText, renderLatex, visibleLength } from './MathText'

export type DrawState = 'hidden' | 'drawing' | 'done'

interface Props {
  item: BoardItem
  state: DrawState
  speed: number
  onDone: () => void
}

/** Milliseconds to "write" a piece of text at the given speed. */
function writeTime(text: string, speed: number): number {
  return Math.min(4000, 250 + visibleLength(text) * 32) / speed
}

function Written({ text, state, speed, onDone }: { text: string; state: DrawState; speed: number; onDone?: () => void }) {
  const p = useProgress(writeTime(text, speed), state !== 'hidden', state === 'done', onDone)
  const len = visibleLength(text)
  const shown = state === 'done' ? len : Math.ceil(p * len)
  return (
    <>
      <MathText text={text} shown={shown} />
      {state === 'drawing' && p < 1 && <span className="pen" aria-hidden />}
    </>
  )
}

/** Writes a list of strings one after another. */
function useSequence(count: number, state: DrawState, onDone: () => void) {
  const [index, setIndex] = useState(0)
  const stateOf = (i: number): DrawState => {
    if (state === 'done') return 'done'
    if (state === 'hidden') return 'hidden'
    if (i < index) return 'done'
    return i === index ? 'drawing' : 'hidden'
  }
  const next = () => {
    if (index + 1 >= count) onDone()
    else setIndex(index + 1)
  }
  return { stateOf, next }
}

function Heading({ item, state, speed, onDone }: Props) {
  const [written, setWritten] = useState(false)
  const line = useProgress(400 / speed, written || state === 'done', state === 'done', onDone)
  return (
    <h2 className={`b-heading c-${item.color}`}>
      <Written text={item.text} state={state} speed={speed} onDone={() => setWritten(true)} />
      <svg className="underline" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden>
        <path d="M1 4 C 25 1, 60 6, 99 2" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - line} />
      </svg>
    </h2>
  )
}

function Bullets({ item, state, speed, onDone }: Props) {
  const lines = item.items.length ? item.items : [item.text]
  const { stateOf, next } = useSequence(lines.length, state, onDone)
  return (
    <ul className={`b-bullets c-${item.color}`}>
      {item.text && item.items.length > 0 && <p className="b-caption"><MathText text={item.text} /></p>}
      {lines.map((line, i) =>
        stateOf(i) === 'hidden' ? null : (
          <li key={i}>
            <Written text={line} state={stateOf(i)} speed={speed} onDone={next} />
          </li>
        ),
      )}
    </ul>
  )
}

function Formula({ item, state, speed, onDone }: Props) {
  const p = useProgress(Math.min(2500, 600 + item.text.length * 25) / speed, state !== 'hidden', state === 'done', onDone)
  return (
    <div className={`b-formula c-${item.color}`} style={{ clipPath: `inset(0 ${100 - p * 100}% 0 0)` }}>
      <div dangerouslySetInnerHTML={{ __html: renderLatex(item.text.replace(/^\$+|\$+$/g, ''), true) }} />
    </div>
  )
}

function Arrow({ state, speed, onDone }: { state: DrawState; speed: number; onDone: () => void }) {
  const p = useProgress(350 / speed, state !== 'hidden', state === 'done', onDone)
  return (
    <svg className="flow-arrow" viewBox="0 0 50 24" aria-hidden>
      <path d="M2 12 C 15 10, 30 14, 44 12" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
      <path d="M36 5 L 46 12 L 36 19" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - Math.max(0, p * 2 - 1)} />
    </svg>
  )
}

function Flow({ item, state, speed, onDone }: Props) {
  // Pieces: box, arrow, box, arrow, box...
  const pieces = item.items.flatMap((_, i) => (i === 0 ? [i] : [-1, i]))
  const { stateOf, next } = useSequence(pieces.length, state, onDone)
  return (
    <div className={`b-flow c-${item.color}`}>
      {item.text && <p className="b-caption"><MathText text={item.text} /></p>}
      <div className="flow-row">
        {pieces.map((piece, i) => {
          const s = stateOf(i)
          if (s === 'hidden') return null
          if (piece === -1) return <Arrow key={i} state={s} speed={speed} onDone={next} />
          return (
            <div key={i} className="flow-box">
              <Written text={item.items[piece]} state={s} speed={speed} onDone={next} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Compare({ item, state, speed, onDone }: Props) {
  const rows = item.items.map((r) => r.split('|').map((c) => c.trim()))
  const { stateOf, next } = useSequence(Math.max(1, rows.length), state, onDone)
  if (rows.length === 0) return null
  return (
    <div className={`b-compare c-${item.color}`}>
      {item.text && <p className="b-caption"><MathText text={item.text} /></p>}
      <table>
        <tbody>
          {rows.map((cells, i) => {
            const s = stateOf(i)
            if (s === 'hidden') return null
            const text = cells.join('   ')
            return (
              <tr key={i} className={i === 0 ? 'head' : ''}>
                <RowCells cells={cells} state={s} speed={speed} onDone={next} total={text} />
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function RowCells({ cells, state, speed, onDone, total }: { cells: string[]; state: DrawState; speed: number; onDone: () => void; total: string }) {
  const p = useProgress(writeTime(total, speed), state !== 'hidden', state === 'done', onDone)
  return (
    <>
      {cells.slice(0, 2).map((c, i) => (
        <td key={i}>
          <MathText text={c} shown={state === 'done' ? Infinity : Math.ceil(p * visibleLength(c))} />
        </td>
      ))}
    </>
  )
}

function Note({ item, state, speed, onDone }: Props) {
  return (
    <div className={`b-note c-${item.color}`}>
      <Written text={item.text} state={state} speed={speed} onDone={onDone} />
    </div>
  )
}

function PlainText({ item, state, speed, onDone }: Props) {
  return (
    <p className={`b-text c-${item.color}`}>
      <Written text={item.text} state={state} speed={speed} onDone={onDone} />
    </p>
  )
}

export function BoardItemView(props: Props) {
  if (props.state === 'hidden') return null
  switch (props.item.kind) {
    case 'heading':
      return <Heading {...props} />
    case 'bullets':
      return <Bullets {...props} />
    case 'formula':
      return <Formula {...props} />
    case 'flow':
      return props.item.items.length ? <Flow {...props} /> : <PlainText {...props} />
    case 'compare':
      return props.item.items.length ? <Compare {...props} /> : <PlainText {...props} />
    case 'note':
      return <Note {...props} />
    case 'plot':
      return props.item.items.length ? <Plot {...props} /> : <PlainText {...props} />
    case 'sketch':
      return <Sketch {...props} />
    default:
      return <PlainText {...props} />
  }
}

/** Rough time in ms to draw a whole board at speed 1, used to keep the drawing in step with the voice. */
export function boardDuration(items: BoardItem[]): number {
  return items.reduce((total, item) => {
    if (item.kind === 'plot') return total + 1200 + item.items.length * 900
    if (item.kind === 'sketch') return total + Math.min(8000, 600 + ((item.svg ?? '').match(/<(line|path|circle|ellipse|rect|polygon|polyline|text)\b/g)?.length ?? 0) * 220)
    const texts = item.items.length ? [item.text, ...item.items] : [item.text]
    return total + texts.reduce((t, s) => t + (s ? Math.min(4000, 250 + visibleLength(s) * 32) : 0), 0)
  }, 0)
}
