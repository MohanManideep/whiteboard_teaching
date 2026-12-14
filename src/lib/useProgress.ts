import { useEffect, useRef, useState } from 'react'

/**
 * Animates a value from 0 to 1 over `durationMs` while `running` is true.
 * Calls `onDone` once when it reaches 1. If `instant` is true it jumps to 1.
 */
export function useProgress(durationMs: number, running: boolean, instant: boolean, onDone?: () => void): number {
  const [progress, setProgress] = useState(instant ? 1 : 0)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    if (!running) return
    if (instant || durationMs <= 0) {
      setProgress(1)
      doneRef.current?.()
      return
    }
    let frame = 0
    let start: number | null = null
    let finished = false
    const tick = (now: number) => {
      if (start === null) start = now
      const p = Math.min(1, (now - start) / durationMs)
      setProgress(p)
      if (p < 1) {
        frame = requestAnimationFrame(tick)
      } else if (!finished) {
        finished = true
        doneRef.current?.()
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [durationMs, running, instant])

  return progress
}
