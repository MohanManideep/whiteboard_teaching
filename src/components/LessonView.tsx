import { useEffect, useRef, useState } from 'react'
import type { TopicProgress } from '../lib/library'
import { downloadNotes } from '../lib/notes'
import { speak, speechSupported, stopSpeaking } from '../lib/speech'
import { loadPrefs, savePrefs } from '../lib/storage'
import { boardDuration } from './BoardItemView'
import { MathText } from './MathText'
import { Whiteboard } from './Whiteboard'

interface Props {
  progress: TopicProgress
  /** True while later steps are still being written. */
  generating: boolean
  voiceName?: string
  onIndex: (i: number) => void
  onAsk: (question: string) => Promise<void>
  onAnswerCheck: (answer: string) => Promise<void>
  asking: boolean
  onQuiz: () => void
  onExit: () => void
}

const SPEEDS = [
  { value: 0.6, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.8, label: 'Fast' },
]

const WORDS_PER_SECOND = 2.6

export function LessonView({ progress, generating, voiceName, onIndex, onAsk, onAnswerCheck, asking, onQuiz, onExit }: Props) {
  const { lesson, steps } = progress
  const index = Math.min(progress.index, steps.length - 1)
  const step = steps[index]
  const prefs = loadPrefs()
  const [speed, setSpeed] = useState(prefs.speed ?? 1)
  const [voice, setVoice] = useState(prefs.voice ?? false)
  const [autoplay, setAutoplay] = useState(false)
  const [instant, setInstant] = useState(false)
  const [drawn, setDrawn] = useState(false)
  const [spoken, setSpoken] = useState(false)
  const [replay, setReplay] = useState(0)
  const [question, setQuestion] = useState('')
  const [answering, setAnswering] = useState(false)
  const [answer, setAnswer] = useState('')
  const [showSteps, setShowSteps] = useState(false)
  const askRef = useRef<HTMLInputElement>(null)
  const onIndexRef = useRef(onIndex)
  onIndexRef.current = onIndex
  const answerRef = useRef<HTMLInputElement>(null)

  const isLast = index === steps.length - 1
  const lessonSteps = steps.filter((s) => !s.question && !s.verdict)

  // With read-aloud on, the drawing speed follows the voice so both finish together.
  const words = step.narration.split(/\s+/).length
  const speechMs = (words / (WORDS_PER_SECOND * speed)) * 1000
  const drawSpeed = voice ? Math.min(3, Math.max(0.4, boardDuration(step.board) / Math.max(1500, speechMs * 0.9))) : speed

  // Reset drawing state whenever the step (or a replay) changes.
  useEffect(() => {
    setInstant(false)
    setDrawn(false)
    setSpoken(false)
    setAnswering(false)
    setAnswer('')
  }, [index, replay])

  useEffect(() => {
    if (voice) speak(step.narration, Math.min(1.4, Math.max(0.7, speed)), voiceName, () => setSpoken(true))
    else stopSpeaking()
  }, [voice, index, replay, step.narration, speed, voiceName])

  useEffect(() => () => stopSpeaking(), [])

  // Autoplay: move on once the board is drawn and the narration has been read.
  useEffect(() => {
    if (!autoplay || !drawn || isLast || answering) return
    if (voice && !spoken) return
    const wait = voice ? 1200 : Math.max(2500, (words / WORDS_PER_SECOND) * 1000)
    const t = setTimeout(() => onIndexRef.current(index + 1), wait)
    return () => clearTimeout(t)
  }, [autoplay, drawn, spoken, voice, isLast, answering, words, index])

  // Keyboard: arrows or space move between steps, R replays (when not typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if ((e.key === 'ArrowRight' || (e.key === ' ' && tag !== 'BUTTON')) && index < steps.length - 1) {
        e.preventDefault()
        onIndex(index + 1)
      }
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
      if (e.key === 'r' || e.key === 'R') setReplay((r) => r + 1)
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

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault()
    const a = answer.trim()
    if (!a || asking) return
    await onAnswerCheck(a)
  }

  const label = step.verdict ? 'Feedback' : step.question ? 'Your question' : `Step ${lessonSteps.indexOf(step) + 1} of ${lessonSteps.length}${generating ? '+' : ''}`

  return (
    <div className="lesson">
      <aside className={`sidebar ${showSteps ? 'open' : ''}`}>
        <button className="link back" onClick={onExit}>
          ← All topics
        </button>
        <h3>{lesson.title}</h3>
        <button className="steps-toggle" aria-expanded={showSteps} onClick={() => setShowSteps((s) => !s)}>
          {showSteps ? 'Hide steps' : `Show all ${steps.length} steps`}
        </button>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={i} className={`${i === index ? 'current' : ''} ${s.question || s.verdict ? 'answer' : ''} ${s.verdict ?? ''}`}>
              <button
                aria-current={i === index ? 'step' : undefined}
                onClick={() => {
                  onIndex(i)
                  setShowSteps(false)
                }}
              >
                {s.verdict ? s.title : s.question ? `Q: ${s.question}` : s.title}
              </button>
            </li>
          ))}
          {generating && <li className="writing">Writing more steps...</li>}
        </ol>
        <div className="sidebar-actions">
          <button onClick={() => downloadNotes(lesson.title, steps)} disabled={generating}>
            Download notes
          </button>
          <button onClick={() => window.print()} disabled={generating}>
            Print / save as PDF
          </button>
        </div>
      </aside>

      <main className="stage">
        <div className="stage-head">
          <span className="step-count">{label}</span>
          <h1>{step.verdict || !step.question ? step.title : step.question}</h1>
        </div>

        <div className={`board ${step.verdict ? `verdict-${step.verdict}` : ''}`}>
          <Whiteboard key={`${index}-${replay}`} items={step.board} speed={drawSpeed} instant={instant} onFinished={() => setDrawn(true)} />
        </div>

        <div className="narration" aria-live="polite">
          <span className="tutor-badge">Tutor</span>
          <p>
            <MathText text={step.narration} />
          </p>
        </div>

        {step.check && drawn && (
          <div className="check-q">
            <strong>Quick check:</strong> <MathText text={step.check} />{' '}
            {!answering ? (
              <button
                className="link"
                onClick={() => {
                  setAnswering(true)
                  setTimeout(() => answerRef.current?.focus(), 0)
                }}
              >
                Answer it
              </button>
            ) : (
              <form className="ask check-form" onSubmit={submitAnswer}>
                <input
                  ref={answerRef}
                  aria-label="Your answer"
                  placeholder="Type your answer..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={asking}
                />
                <button className="primary" disabled={asking || !answer.trim()}>
                  {asking ? 'Checking...' : 'Check'}
                </button>
              </form>
            )}
          </div>
        )}

        <div className="controls">
          <button disabled={index === 0} onClick={() => onIndex(index - 1)} aria-label="Previous step">
            ← Back
          </button>
          <button onClick={() => setReplay((r) => r + 1)}>↻ Replay</button>
          {!drawn && <button onClick={() => setInstant(true)}>Show all</button>}
          {isLast && !generating ? (
            <button className="primary" onClick={onQuiz}>
              {progress.quizScore ? 'Review quiz' : 'Finish: take the quiz'}
            </button>
          ) : (
            <button className="primary" disabled={isLast} onClick={() => onIndex(index + 1)} aria-label="Next step">
              {isLast ? 'More coming...' : 'Next →'}
            </button>
          )}
          <span className="spacer" />
          <select
            value={speed}
            onChange={(e) => {
              setSpeed(Number(e.target.value))
              savePrefs({ speed: Number(e.target.value) })
            }}
            aria-label="Speed"
          >
            {SPEEDS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {speechSupported && (
            <label className="check">
              <input
                type="checkbox"
                checked={voice}
                onChange={(e) => {
                  setVoice(e.target.checked)
                  savePrefs({ voice: e.target.checked })
                }}
              />
              Read aloud
            </label>
          )}
          <label className="check">
            <input type="checkbox" checked={autoplay} onChange={(e) => setAutoplay(e.target.checked)} />
            Autoplay
          </label>
        </div>

        <form className="ask" onSubmit={submit}>
          <input
            ref={askRef}
            aria-label="Ask the tutor"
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

      {/* Print-only version of the whole lesson. */}
      <div className="print-only">
        <h1>{lesson.title}</h1>
        {steps.map((s, i) => (
          <section key={i} className="print-step">
            <h2>{s.question && !s.verdict ? `Q: ${s.question}` : s.title}</h2>
            <div className="board">
              <Whiteboard items={s.board} speed={1} instant />
            </div>
            <p>
              <MathText text={s.narration} />
            </p>
          </section>
        ))}
      </div>
    </div>
  )
}
