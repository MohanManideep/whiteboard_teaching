import { useState } from 'react'
import type { Quiz } from '../lib/schema'
import { MathText } from './MathText'

interface Props {
  title: string
  quiz: Quiz
  onFinish: (right: number, total: number) => void
  onBack: () => void
  /** The next topic of the course, if there is one. */
  next: string | null
  onNext: () => void
}

export function QuizView({ title, quiz, onFinish, onBack, next, onNext }: Props) {
  const [picked, setPicked] = useState<(number | null)[]>(() => quiz.questions.map(() => null))
  const answered = picked.filter((p) => p !== null).length
  const right = picked.filter((p, i) => p === quiz.questions[i].answer).length
  const finished = answered === quiz.questions.length && answered > 0

  const choose = (q: number, option: number) => {
    if (picked[q] !== null) return
    const next = picked.map((p, i) => (i === q ? option : p))
    setPicked(next)
    if (next.every((p) => p !== null)) {
      onFinish(next.filter((p, i) => p === quiz.questions[i].answer).length, quiz.questions.length)
    }
  }

  return (
    <section className="outline quiz">
      <button className="link back" onClick={onBack}>
        ← Back to the lesson
      </button>
      <h1>Quiz: {title}</h1>

      {quiz.summary.length > 0 && <div className="card takeaways">
        <h2>Key takeaways</h2>
        <ul>
          {quiz.summary.map((s, i) => (
            <li key={i}>
              <MathText text={s} />
            </li>
          ))}
        </ul>
      </div>}
      {quiz.questions.length === 0 && <p className="hint">There are no questions for this lesson.</p>}

      {quiz.questions.map((q, qi) => (
        <fieldset key={qi} className="card question">
          <legend>
            <span className="num">{qi + 1}.</span> <MathText text={q.question} />
          </legend>
          <div className="options">
            {q.options.map((o, oi) => {
              const state =
                picked[qi] === null ? '' : oi === q.answer ? 'right' : oi === picked[qi] ? 'wrong' : 'faded'
              return (
                <button key={oi} className={`option ${state}`} disabled={picked[qi] !== null} onClick={() => choose(qi, oi)}>
                  <MathText text={o} />
                </button>
              )
            })}
          </div>
          {picked[qi] !== null && (
            <p className={picked[qi] === q.answer ? 'ok' : 'bad'} role="status">
              {picked[qi] === q.answer ? '✓ Correct. ' : '✗ Not quite. '}
              <MathText text={q.explanation} />
            </p>
          )}
        </fieldset>
      ))}

      {finished && (
        <div className="card result" role="status">
          <h2>
            You got {right} of {quiz.questions.length}
            {right === quiz.questions.length ? ' – perfect!' : right >= quiz.questions.length / 2 ? ' – nice work!' : ''}
          </h2>
          <div className="row end">
            <button onClick={() => setPicked(quiz.questions.map(() => null))}>Try again</button>
            <button className="primary" onClick={onNext}>
              {next ? `Next: ${next} →` : 'All topics'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
