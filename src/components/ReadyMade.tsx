import type { Course } from '../lib/library'
import { READY } from '../ready'

/** The lessons that come with the app. */
export function ReadyMade({ courses, onOpen }: { courses: Course[]; onOpen: (id: string) => void }) {
  return (
    <div className="card">
      <h2>Ready-made lessons</h2>
      <div className="ready">
        {READY.map((r) => {
          const saved = courses.find((c) => c.readyId === r.id)
          const done = saved && saved.outline.topics.every((t) => saved.topics[t.title]?.done)
          return (
            <button key={r.id} className="ready-item" onClick={() => onOpen(r.id)}>
              <small>
                {r.subject}
                {done ? ' · ✓ done' : saved ? ' · started' : ''}
              </small>
              <strong>{r.title}</strong>
              <span>{r.summary}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
