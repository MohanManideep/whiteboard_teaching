import { useEffect, useRef, useState } from 'react'
import type { BoardItem } from '../lib/schema'
import { BoardItemView, type DrawState } from './BoardItemView'

interface Props {
  items: BoardItem[]
  speed: number
  /** Show everything at once, without the drawing animation. */
  instant: boolean
  onFinished?: () => void
}

/** A whiteboard that draws its items one after another. Remount (change `key`) to redraw. */
export function Whiteboard({ items, speed, instant, onFinished }: Props) {
  const [active, setActive] = useState(0)

  const finished = instant || active >= items.length
  const onFinishedRef = useRef(onFinished)
  onFinishedRef.current = onFinished
  useEffect(() => {
    if (finished) onFinishedRef.current?.()
  }, [finished])

  const stateOf = (i: number): DrawState => {
    if (instant || i < active) return 'done'
    return i === active ? 'drawing' : 'hidden'
  }

  return (
    <div className="board-surface">
      {items.map((item, i) => (
        <BoardItemView
          key={i}
          item={item}
          state={stateOf(i)}
          speed={speed}
          onDone={() => setActive((a) => (a === i ? a + 1 : a))}
        />
      ))}
    </div>
  )
}
