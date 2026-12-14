import { useState } from 'react'
import { answerQuestion, friendlyError, makeLesson, makeOutline, type ModelId, type TutorSettings } from './lib/ai'
import type { Material } from './lib/material'
import type { Lesson, Outline } from './lib/schema'
import { loadKey, loadModel, saveKey, saveModel } from './lib/storage'
import { LessonView, type LessonStep } from './components/LessonView'
import { LEVELS, Settings } from './components/Settings'
import { Upload } from './components/Upload'

type Stage = 'setup' | 'outline' | 'lesson'

export default function App() {
  const initialKey = loadKey()
  const [apiKey, setApiKey] = useState(initialKey.key)
  const [remember, setRemember] = useState(initialKey.remember)
  const [model, setModel] = useState<ModelId>(loadModel() ?? 'claude-opus-5-5')
  const [level, setLevel] = useState<string>(LEVELS[0])
  const [showSettings, setShowSettings] = useState(false)

  const [stage, setStage] = useState<Stage>('setup')
  const [material, setMaterial] = useState<Material | null>(null)
  const [outline, setOutline] = useState<Outline | null>(null)
  const [focus, setFocus] = useState('')
  const [customTopic, setCustomTopic] = useState('')
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [steps, setSteps] = useState<LessonStep[]>([])
  const [index, setIndex] = useState(0)
  const [qa, setQa] = useState<{ question: string; reply: string }[]>([])

  const [busy, setBusy] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const settings: TutorSettings = { apiKey, model, level }

  const updateSettings = (next: { apiKey?: string; remember?: boolean; model?: ModelId; level?: string }) => {
    const key = next.apiKey ?? apiKey
    const rem = next.remember ?? remember
    if (next.apiKey !== undefined) setApiKey(next.apiKey)
    if (next.remember !== undefined) setRemember(next.remember)
    if (next.apiKey !== undefined || next.remember !== undefined) saveKey(key, rem)
    if (next.model) {
      setModel(next.model)
      saveModel(next.model)
    }
    if (next.level) setLevel(next.level)
  }

  const run = async (label: string, task: () => Promise<void>) => {
    setError(null)
    setBusy(label)
    try {
      await task()
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(null)
    }
  }

  const start = () =>
    material &&
    run('Reading your material and planning the topics...', async () => {
      setOutline(await makeOutline(settings, material))
      setStage('outline')
    })

  const teach = (topic: string) =>
    material &&
    run(`Preparing the lesson on "${topic}"...`, async () => {
      const result = await makeLesson(settings, material, topic, focus)
      setLesson(result)
      setSteps(result.steps)
      setIndex(0)
      setQa([])
      setStage('lesson')
    })

  const ask = async (question: string) => {
    if (!material || !lesson) return
    setError(null)
    setAsking(true)
    try {
      const answer = await answerQuestion(settings, material, lesson, steps[index], question, qa)
      setQa((prev) => [...prev, { question, reply: answer.reply }])
      const answerStep: LessonStep = {
        title: question,
        question,
        narration: answer.reply,
        board: answer.board,
        check: '',
      }
      const at = index + 1
      setSteps((prev) => [...prev.slice(0, at), answerStep, ...prev.slice(at)])
      setIndex(at)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setAsking(false)
    }
  }

  const keyLooksValid = apiKey.startsWith('sk-') && apiKey.length > 20

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={() => setStage(material && outline ? 'outline' : 'setup')}>
          <span className="logo" aria-hidden>✎</span> Whiteboard Tutor
        </div>
        {stage !== 'setup' && (
          <button className="link" onClick={() => setShowSettings(true)}>
            Settings
          </button>
        )}
      </header>

      {error && (
        <div className="error" role="alert">
          {error}
          <button className="link" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      {stage === 'setup' && (
        <section className="setup">
          <div className="hero">
            <h1>Learn anything on a whiteboard</h1>
            <p>Upload your study material and an AI tutor will explain it step by step, drawing as it goes.</p>
          </div>
          <div className="card">
            <h2>1. Your study material</h2>
            <Upload material={material} onMaterial={setMaterial} onError={setError} />
          </div>
          <div className="card">
            <h2>2. Your AI key</h2>
            <Settings apiKey={apiKey} remember={remember} model={model} level={level} onChange={updateSettings} />
          </div>
          <button className="primary big" disabled={!material || !keyLooksValid || !!busy} onClick={start}>
            Start learning
          </button>
          {!keyLooksValid && apiKey && <p className="hint">That doesn't look like an Anthropic key (it should start with sk-ant-).</p>}
        </section>
      )}

      {stage === 'outline' && outline && (
        <section className="outline">
          <button className="link back" onClick={() => setStage('setup')}>
            ← Change material
          </button>
          <h1>{outline.title}</h1>
          <p className="summary">{outline.summary}</p>
          <label className="field">
            <span>Anything you want the tutor to focus on? (optional)</span>
            <input
              placeholder="e.g. more examples, exam tips, the intuition behind the formulas"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
          </label>
          <div className="topics">
            {outline.topics.map((t, i) => (
              <button key={i} className="topic" disabled={!!busy} onClick={() => teach(t.title)}>
                <span className="num">{i + 1}</span>
                <strong>{t.title}</strong>
                <span>{t.description}</span>
              </button>
            ))}
          </div>
          <form
            className="ask"
            onSubmit={(e) => {
              e.preventDefault()
              if (customTopic.trim()) teach(customTopic.trim())
            }}
          >
            <input
              placeholder="Or name a topic from the material..."
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
            />
            <button className="primary" disabled={!customTopic.trim() || !!busy}>
              Teach me
            </button>
          </form>
        </section>
      )}

      {stage === 'lesson' && lesson && steps.length > 0 && (
        <LessonView
          lesson={lesson}
          steps={steps}
          index={Math.min(index, steps.length - 1)}
          onIndex={setIndex}
          onAsk={ask}
          asking={asking}
          onExit={() => setStage('outline')}
        />
      )}

      {busy && (
        <div className="overlay">
          <div className="loader">
            <div className="scribble" aria-hidden />
            <p>{busy}</p>
            <small>This can take up to a minute.</small>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="overlay" onClick={() => setShowSettings(false)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h2>Settings</h2>
            <Settings apiKey={apiKey} remember={remember} model={model} level={level} onChange={updateSettings} />
            <div className="row end">
              <button className="primary" onClick={() => setShowSettings(false)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
