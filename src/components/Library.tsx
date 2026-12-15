import type { Course } from '../lib/library'

interface Props {
  courses: Course[]
  onOpen: (c: Course) => void
  onDelete: (c: Course) => void
}

function ago(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h ago`
  return new Date(ms).toLocaleDateString()
}

/** Saved courses on this device. */
export function Library({ courses, onOpen, onDelete }: Props) {
  if (courses.length === 0) return null
  return (
    <div className="card">
      <h2>Continue learning</h2>
      <ul className="library">
        {courses.map((c) => {
          const total = c.outline.topics.length
          const done = c.outline.topics.filter((t) => c.topics[t.title]?.done).length
          return (
            <li key={c.id}>
              <button className="library-item" onClick={() => onOpen(c)}>
                <strong>{c.title}</strong>
                <small>
                  {done}/{total} topics done · {ago(c.updatedAt)}
                </small>
                <span className="bar" aria-hidden>
                  <span style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
                </span>
              </button>
              <button
                className="link danger"
                aria-label={`Delete ${c.title}`}
                onClick={() => {
                  if (window.confirm(`Delete "${c.title}" and its lessons from this device?`)) onDelete(c)
                }}
              >
                Delete
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
