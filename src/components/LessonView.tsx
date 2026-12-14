import { useEffect, useRef, useState } from 'react'
import type { Lesson, Step } from '../lib/schema'
import { speak, speechSupported, stopSpeaking } from '../lib/speech'
import { MathText } from './MathText'
import { Whiteboard } from './Whiteboard'

export interface LessonStep extends Step {
  /** Set for steps added to answer a learner's question. */
  question?: string
}

interface Props {
  lesson: Lesson
  steps: LessonStep[]
  index: number
  onIndex: (i: number) => void
  onAsk: (question: string) => Promise<void>
  asking: boolean
  onExit: () => void
}

const SPEEDS = [
  { value: 0.6, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.8, label: 'Fast' },
]

export function LessonView({ lesson, steps, index, onIndex, onAsk, asking, onExit }: Props) {
  const step = steps[index]
  const [speed, setSpeed] = useState(1)
  const [instant, setInstant] = useState(false)
  const [drawn, setDrawn] = useState(false)
  const [voice, setVoice] = useState(false)
  const [replay, setReplay] = useState(0)
  const [question, setQuestion] = useState('')
  const askRef = useRef<HTMLInputElement>(null)

  // Reset drawing state whenever the step (or a replay) changes.
  useEffect(() => {
    setInstant(false)
    setDrawn(false)
  }, [index, replay])

  useEffect(() => {
    if (voice) speak(step.narration, Math.min(1.3, Math.max(0.8, speed)))
    else stopSpeaking()
  }, [voice, index, replay, step.narration, speed])

  useEffect(() => () => stopSpeaking(), [])

  // Keyboard: arrows move between steps (when not typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return
      if (e.key === 'ArrowRight' && index < steps.length - 1) onIndex(index + 1)
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, steps.length, onIndex])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = question.trim()
    if (!q || asking) return
    await onAsk(q)
    setQuestion('')
  }

  const isLast = index === steps.length - 1

  return (
    <div className="lesson">
      <aside className="sidebar">
        <button className="link back" onClick={onExit}>
          ← All topics
        </button>
        <h3>{lesson.title}</h3>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i} className={`${i === index ? 'current' : ''} ${s.question ? 'answer' : ''}`}>
              <button onClick={() => onIndex(i)}>{s.question ? `Q: ${s.question}` : s.title}</button>
            </li>
          ))}
        </ol>
      </aside>

      <main className="stage">
        <div className="stage-head">
          <span className="step-count">
            {step.question ? 'Your question' : `Step ${steps.slice(0, index + 1).filter((s) => !s.question).length} of ${steps.filter((s) => !s.question).length}`}
          </span>
          <h1>{step.question ? step.question : step.title}</h1>
        </div>

        <div className="board">
          <Whiteboard
            key={`${index}-${replay}`}
            items={step.board}
            speed={speed}
            instant={instant}
            onFinished={() => setDrawn(true)}
          />
        </div>

        <div className="narration">
          <span className="tutor-badge">Tutor</span>
          <p>
            <MathText text={step.narration} />
          </p>
        </div>

        {step.check && drawn && (
          <div className="check-q">
            <strong>Quick check:</strong> <MathText text={step.check} />{' '}
            <button className="link" onClick={() => {
              setQuestion(`About "${step.check}": `)
              askRef.current?.focus()
            }}>
              Answer it
            </button>
          </div>
        )}

        <div className="controls">
          <button disabled={index === 0} onClick={() => onIndex(index - 1)}>
            ← Back
          </button>
          <button onClick={() => setReplay((r) => r + 1)}>↻ Replay</button>
          {!drawn ? (
            <button onClick={() => setInstant(true)}>Show all</button>
          ) : null}
          <button className="primary" disabled={isLast} onClick={() => onIndex(index + 1)}>
            {isLast ? 'Lesson complete' : 'Next →'}
          </button>
          <span className="spacer" />
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Drawing speed">
            {SPEEDS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {speechSupported && (
            <label className="check">
              <input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} />
              Read aloud
            </label>
          )}
        </div>

        <form className="ask" onSubmit={submit}>
          <input
            ref={askRef}
            placeholder="Ask the tutor about this step..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={asking}
          />
          <button className="primary" disabled={asking || !question.trim()}>
            {asking ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </main>
    </div>
  )
}
