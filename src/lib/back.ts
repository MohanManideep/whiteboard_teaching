import { useEffect, useRef } from 'react'

/**
 * Makes the Back button (and the back gesture on phones) go up one screen inside the app, not out of it.
 * `depth` is how many screens deep the learner is; `onBack` gets the depth to return to.
 */
export function useBackButton(depth: number, onBack: (to: number) => void): void {
  /** Where the browser's history stands, counted in screens. */
  const at = useRef<number | null>(null)
  const latest = useRef({ depth, onBack })
  useEffect(() => {
    latest.current = { depth, onBack }
  })

  useEffect(() => {
    at.current ??= (history.state as { depth?: number } | null)?.depth ?? 0
    if (depth < at.current) {
      const steps = depth - at.current
      at.current = depth
      history.go(steps)
    }
    while (at.current < depth) history.pushState({ depth: ++at.current }, '')
  }, [depth])

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const to = (e.state as { depth?: number } | null)?.depth ?? 0
      if (to === at.current) return
      const now = latest.current
      if (to < now.depth) {
        at.current = to
        now.onBack(to)
      } else {
        // Forward to a screen that is gone: stay here.
        at.current = now.depth
        history.go(now.depth - to)
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
}
