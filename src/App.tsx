import { useEffect, useState } from 'react'
import {
  answerQuestion,
  fetchLinks,
  friendlyError,
  gradeAnswer,
  makeLesson,
  makeOutline,
  makeQuiz,
  onActivity,
  onUsage,
  type TutorSettings,
} from './lib/ai'
import {
  deleteCourse,
  lastCourseId,
  listCourses,
  newId,
  rememberLastCourse,
  saveCourse,
  type Course,
  type LessonStep,
  type TopicProgress,
} from './lib/library'
import { applyPageRanges, hasLinks, MAX_PAGES, materialBytes, materialTitle, parseRange, type Source } from './lib/material'
import { provider as providerInfo, type ProviderId } from './lib/providers'
import { loadKey, loadModel, loadPrefs, loadProvider, saveKey, saveModel, savePrefs, saveProvider } from './lib/storage'
import { Library } from './components/Library'
import { LessonView } from './components/LessonView'
import { QuizView } from './components/QuizView'
import { LEVELS, Settings, type SettingsValue } from './components/Settings'
import { Upload } from './components/Upload'

type Stage = 'home' | 'outline' | 'lesson' | 'quiz'

const BIG_MATERIAL = 5 * 1024 * 1024

export default function App() {
  const prefs = loadPrefs()
  const [providerId, setProviderId] = useState<ProviderId>(loadProvider)
  const initialKey = loadKey(providerId)
  const [apiKey, setApiKey] = useState(initialKey.key)
  const [remember, setRemember] = useState(initialKey.remember)
  const [model, setModel] = useState<string>(() => loadModel(providerId))
  const [level, setLevel] = useState<string>(prefs.level ?? LEVELS[0])
  const [voiceName, setVoiceName] = useState<string | undefined>(prefs.voiceName)
  const [showSettings, setShowSettings] = useState(false)

  const [stage, setStage] = useState<Stage>('home')
  const [draft, setDraft] = useState<Source[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [course, setCourse] = useState<Course | null>(null)
  const [topic, setTopic] = useState<string | null>(null)
  const [focus, setFocus] = useState('')
  const [customTopic, setCustomTopic] = useState('')

  const [busy, setBusy] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState<{ again: () => void } | null>(null)
  const [spent, setSpent] = useState(0)
  const [activity, setActivity] = useState('')

  const settings: TutorSettings = { provider: providerId, apiKey, model, level }
  const progress: TopicProgress | null = course && topic ? (course.topics[topic] ?? null) : null

  // Load the saved library, and reopen the last course after a page refresh.
  useEffect(() => {
    listCourses().then((all) => {
      setCourses(all)
      const last = all.find((c) => c.id === lastCourseId())
      if (last) {
        setCourse(last)
        setStage('outline')
      }
    })
    onUsage((dollars) => setSpent((s) => s + dollars))
    onActivity((a) =>
      setActivity(
        a.kind === 'thinking'
          ? 'The AI is thinking...'
          : a.kind === 'writing'
            ? `Writing... (${a.chars} characters so far)`
            : a.kind === 'retrying'
              ? `The AI service is busy. Trying again (${a.attempt} of 3)...`
              : 'Connected. Waiting for the AI...',
      ),
    )
    return () => {
      onUsage(null)
      onActivity(null)
    }
  }, [])

  // Save the course whenever it changes.
  useEffect(() => {
    if (!course) return
    const t = setTimeout(() => {
      saveCourse(course)
      setCourses((all) => [course, ...all.filter((c) => c.id !== course.id)])
    }, 300)
    return () => clearTimeout(t)
  }, [course])

  const updateSettings = (next: Partial<SettingsValue>) => {
    if (next.provider && next.provider !== providerId) {
      const k = loadKey(next.provider)
      setProviderId(next.provider)
      saveProvider(next.provider)
      setApiKey(k.key)
      setRemember(k.remember)
      setModel(loadModel(next.provider))
      return
    }
    const key = next.apiKey ?? apiKey
    const rem = next.remember ?? remember
    if (next.apiKey !== undefined) setApiKey(next.apiKey)
    if (next.remember !== undefined) setRemember(next.remember)
    if (next.apiKey !== undefined || next.remember !== undefined) saveKey(providerId, key, rem)
    if (next.model !== undefined) {
      setModel(next.model)
      saveModel(providerId, next.model, next.customModel)
    }
    if (next.level) {
      setLevel(next.level)
      savePrefs({ level: next.level })
    }
    if ('voiceName' in next) {
      setVoiceName(next.voiceName)
      savePrefs({ voiceName: next.voiceName })
    }
  }

  const fail = (e: unknown, again: () => void) => {
    setError(friendlyError(e))
    setRetry({ again })
  }

  const run = async (label: string, task: () => Promise<void>, again: () => void) => {
    setError(null)
    setActivity('')
    setBusy(label)
    try {
      await task()
    } catch (e) {
      fail(e, again)
    } finally {
      setBusy(null)
    }
  }

  const openCourse = (c: Course | null, next: Stage = 'outline') => {
    setCourse(c)
    rememberLastCourse(c?.id ?? null)
    setTopic(null)
    setStage(c ? next : 'home')
  }

  const updateTopic = (key: string, change: (p: TopicProgress) => TopicProgress) =>
    setCourse((c) => (c && c.topics[key] ? { ...c, topics: { ...c.topics, [key]: change(c.topics[key]) } } : c))

  const start = () =>
    run(
      hasLinks({ sources: draft }) ? 'Reading your links...' : 'Reading your material and planning the topics...',
      async () => {
        let material = await applyPageRanges({ sources: draft })
        if (hasLinks(material)) material = await fetchLinks(settings, material, (s) => setBusy(s))
        setBusy('Planning the topics...')
        const outline = await makeOutline(settings, material)
        const now = Date.now()
        openCourse({ id: newId(), title: outline.title, material, outline, topics: {}, createdAt: now, updatedAt: now })
        setDraft([])
      },
      () => start(),
    )

  const teach = async (name: string, regenerate = false) => {
    if (!course) return
    if (course.topics[name] && !regenerate) {
      setTopic(name)
      setStage('lesson')
      return
    }
    setError(null)
    setActivity('')
    setBusy(`Preparing the lesson on "${name}"...`)
    setGenerating(true)
    let started = false
    try {
      const lesson = await makeLesson(settings, course.material, name, focus, (title, steps) => {
        setCourse((c) => {
          if (!c) return c
          const prev = c.topics[name]
          const next: TopicProgress = prev
            ? { ...prev, lesson: { title, steps }, steps: mergeSteps(steps, prev.steps) }
            : { lesson: { title, steps }, steps, index: 0, qa: [] }
          return { ...c, topics: { ...c.topics, [name]: next } }
        })
        if (!started) {
          started = true
          setTopic(name)
          setStage('lesson')
          setBusy(null)
        }
      })
      // Final, validated lesson. Keep any question steps the learner added meanwhile.
      setCourse((c) => {
        if (!c) return c
        const prev = c.topics[name]
        const next: TopicProgress = prev
          ? { ...prev, lesson, steps: mergeSteps(lesson.steps, prev.steps) }
          : { lesson, steps: lesson.steps, index: 0, qa: [] }
        return { ...c, topics: { ...c.topics, [name]: next } }
      })
      setTopic(name)
      setStage('lesson')
    } catch (e) {
      fail(e, () => teach(name, true))
      if (started) return // keep the steps that did arrive; "Try again" rewrites the lesson
      // Drop a lesson that never started, so it can be generated again.
      setCourse((c) => {
        if (!c?.topics[name]) return c
        const topics = { ...c.topics }
        delete topics[name]
        return { ...c, topics }
      })
      setStage('outline')
    } finally {
      setBusy(null)
      setGenerating(false)
    }
  }

  const insertStep = (step: LessonStep) => {
    if (!topic) return
    updateTopic(topic, (p) => {
      const at = p.index + 1
      return { ...p, steps: [...p.steps.slice(0, at), step, ...p.steps.slice(at)], index: at }
    })
  }

  const ask = async (question: string) => {
    if (!course || !progress || !topic) return
    setError(null)
    setAsking(true)
    try {
      const answer = await answerQuestion(settings, course.material, progress.lesson, progress.steps[progress.index], question, progress.qa)
      updateTopic(topic, (p) => ({ ...p, qa: [...p.qa, { question, reply: answer.reply }] }))
      insertStep({ title: question, question, narration: answer.reply, board: answer.board, check: '' })
    } catch (e) {
      fail(e, () => ask(question))
    } finally {
      setAsking(false)
    }
  }

  const answerCheck = async (answer: string) => {
    if (!course || !progress) return
    const step = progress.steps[progress.index]
    setError(null)
    setAsking(true)
    try {
      const grade = await gradeAnswer(settings, course.material, progress.lesson, step, answer)
      const label = grade.verdict === 'correct' ? 'Correct!' : grade.verdict === 'partly' ? 'Partly right' : 'Not quite'
      insertStep({
        title: `${label} – ${step.check}`,
        question: `Your answer: ${answer}`,
        verdict: grade.verdict,
        narration: grade.feedback,
        board: grade.board,
        check: '',
      })
    } catch (e) {
      fail(e, () => answerCheck(answer))
    } finally {
      setAsking(false)
    }
  }

  const openQuiz = () => {
    if (!course || !progress || !topic) return
    if (progress.quiz) {
      setStage('quiz')
      return
    }
    const key = topic
    run(
      'Writing a short quiz...',
      async () => {
        const quiz = await makeQuiz(settings, course.material, progress.lesson)
        updateTopic(key, (p) => ({ ...p, quiz }))
        setStage('quiz')
      },
      () => openQuiz(),
    )
  }

  const keyLooksValid = providerInfo(providerId).looksValid(apiKey) && !!model
  const draftBytes = materialBytes({ sources: draft })
  const tooManyPages = draft.some((s) => {
    if (s.kind !== 'pdf' || !s.pages) return false
    try {
      return (s.range?.trim() ? parseRange(s.range, s.pages).length : s.pages) > MAX_PAGES
    } catch {
      return true
    }
  })

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => openCourse(null)} aria-label="Whiteboard Tutor home">
          <span className="logo" aria-hidden>
            ✎
          </span>{' '}
          Whiteboard Tutor
        </button>
        <div className="topbar-right">
          {spent > 0 && (
            <span className="spent" title="Estimated API cost of this browser session">
              ≈ ${spent < 0.01 ? spent.toFixed(3) : spent.toFixed(2)} used
            </span>
          )}
          {(stage !== 'home' || courses.length > 0) && (
            <button className="link" onClick={() => setShowSettings(true)}>
              Settings
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          <span className="error-actions">
            {retry && (
              <button
                className="link"
                onClick={() => {
                  setError(null)
                  setRetry(null)
                  retry.again()
                }}
              >
                Try again
              </button>
            )}
            <button
              className="link"
              onClick={() => {
                setError(null)
                setRetry(null)
              }}
            >
              Dismiss
            </button>
          </span>
        </div>
      )}

      {stage === 'home' && (
        <section className="setup">
          <div className="hero">
            <h1>Learn anything on a whiteboard</h1>
            <p>Give the tutor a topic, your slides, notes or web links, and it will teach you step by step, drawing as it goes.</p>
          </div>
          <Library courses={courses} onOpen={(c) => openCourse(c)} onDelete={async (c) => {
            await deleteCourse(c.id)
            setCourses((all) => all.filter((x) => x.id !== c.id))
          }} />
          <div className="card">
            <h2>1. What do you want to learn?</h2>
            <Upload
              sources={draft}
              onChange={setDraft}
              onError={(m) => {
                setRetry(null)
                setError(m)
              }}
            />
            {draftBytes > BIG_MATERIAL && (
              <p className="hint warn">
                This is a lot of material (about {(draftBytes / 1024 / 1024).toFixed(0)} MB). Each lesson re-reads it, so it may cost more.
                Splitting it into chapters is cheaper and faster.
              </p>
            )}
          </div>
          <div className="card">
            <h2>2. Your AI key</h2>
            <p className="hint">Use an Anthropic, OpenAI or Google Gemini key.</p>
            <Settings provider={providerId} apiKey={apiKey} remember={remember} model={model} level={level} onChange={updateSettings} />
          </div>
          <button className="primary big" disabled={draft.length === 0 || !keyLooksValid || tooManyPages || !!busy} onClick={start}>
            Start learning
          </button>
          {!keyLooksValid && apiKey && (
            <p className="hint">
              That doesn't look like a valid {providerInfo(providerId).keyLabel} (it should look like {providerInfo(providerId).keyPlaceholder}).
            </p>
          )}
        </section>
      )}

      {stage === 'outline' && course && (
        <section className="outline">
          <button className="link back" onClick={() => openCourse(null)}>
            ← Home
          </button>
          <h1>{course.outline.title}</h1>
          <p className="summary">{course.outline.summary}</p>
          <p className="hint">From: {materialTitle(course.material)}</p>
          <label className="field">
            <span>Anything you want the tutor to focus on? (optional)</span>
            <input
              placeholder="e.g. more examples, exam tips, the intuition behind the formulas"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
          </label>
          <div className="topics">
            {course.outline.topics.map((t, i) => {
              const p = course.topics[t.title]
              return (
                <button key={i} className={`topic ${p?.done ? 'done' : ''}`} disabled={!!busy} onClick={() => teach(t.title)}>
                  <span className="num">{p?.done ? '✓' : i + 1}</span>
                  <strong>{t.title}</strong>
                  <span>{t.description}</span>
                  {p && (
                    <span className="topic-status">
                      {p.quizScore ? `Quiz ${p.quizScore.right}/${p.quizScore.total}` : p.done ? 'Done' : 'Continue →'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <form
            className="ask"
            onSubmit={(e) => {
              e.preventDefault()
              if (customTopic.trim()) teach(customTopic.trim())
            }}
          >
            <input
              aria-label="Your own topic"
              placeholder="Or name any other topic..."
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
            />
            <button className="primary" disabled={!customTopic.trim() || !!busy}>
              Teach me
            </button>
          </form>
        </section>
      )}

      {stage === 'lesson' && course && progress && progress.steps.length > 0 && topic && (
        <LessonView
          progress={progress}
          generating={generating}
          voiceName={voiceName}
          onIndex={(i) => updateTopic(topic, (p) => ({ ...p, index: i }))}
          onAsk={ask}
          onAnswerCheck={answerCheck}
          asking={asking}
          onQuiz={openQuiz}
          onExit={() => setStage('outline')}
        />
      )}

      {stage === 'quiz' && progress?.quiz && topic && (
        <QuizView
          title={progress.lesson.title}
          quiz={progress.quiz}
          onFinish={(right, total) => updateTopic(topic, (p) => ({ ...p, quizScore: { right, total }, done: true }))}
          onBack={() => setStage('lesson')}
          onTopics={() => setStage('outline')}
        />
      )}

      {busy && (
        <div className="overlay" role="status" aria-live="polite">
          <div className="loader">
            <div className="scribble" aria-hidden />
            <p>{busy}</p>
            {activity && <p className="activity">{activity}</p>}
            <small>
              {generating ? 'The first steps appear as soon as they are written.' : 'This can take up to a minute.'} Keep this page open
              meanwhile.
            </small>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="overlay" onClick={() => setShowSettings(false)}>
          <div className="card modal" role="dialog" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
            <h2>Settings</h2>
            <Settings
              provider={providerId}
              apiKey={apiKey}
              remember={remember}
              model={model}
              level={level}
              voiceName={voiceName}
              showVoice
              onChange={updateSettings}
            />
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

/** Puts the final lesson steps in place of the streamed ones, keeping the learner's question steps where they were. */
function mergeSteps(lessonSteps: LessonStep[], current: LessonStep[]): LessonStep[] {
  const result: LessonStep[] = []
  let n = 0
  for (const s of current) {
    if (s.question || s.verdict) result.push(s)
    else if (n < lessonSteps.length) result.push(lessonSteps[n++])
  }
  return [...result, ...lessonSteps.slice(n)]
}
