import { useEffect, useRef, useState } from 'react'
import type { TutorSettings } from './lib/ai'
import {
  changeCourse,
  deleteCourse,
  lastCourseId,
  light,
  listCourses,
  loadCourse,
  newId,
  OWN_TOPIC,
  rememberLastCourse,
  saveCourse,
  type Course,
  type LessonPage,
  type TopicProgress,
} from './lib/library'
import { applyPageRanges, hasLinks, MAX_PAGES, materialBytes, materialTitle, parseRange, readPdfText, type Material, type Source } from './lib/material'
import { useBackButton } from './lib/back'
import { provider as providerInfo, type ProviderId } from './lib/providers'
import type { Lesson, Page } from './lib/schema'
import { loadKey, loadModel, loadPrefs, loadProvider, saveKey, saveModel, savePrefs, saveProvider, type Teacher } from './lib/storage'
import { Backup } from './components/Backup'
import { Library } from './components/Library'
import { LessonPlayer } from './components/LessonPlayer'
import { QuizView } from './components/QuizView'
import { ReadyMade } from './components/ReadyMade'
import { LEVELS, Settings, type SettingsValue } from './components/Settings'
import { Upload } from './components/Upload'
import { DEFAULT_AI_VOICE } from './lib/voice'

type Stage = 'home' | 'outline' | 'lesson' | 'quiz'

const STAGES: Stage[] = ['home', 'outline', 'lesson', 'quiz']

const BIG_MATERIAL = 5 * 1024 * 1024

/** The built-in teacher and the AI teacher are loaded when they are first needed. */
const builtin = () => import('./lib/teacher/tutor')
const aiTeacher = () => import('./lib/ai')

/** Set when an error came from the AI service, so its message can be explained. */
class AiFailure extends Error {}

/** The learner cancelled the work, or wants the built-in teacher to do it. */
class Stopped extends Error {}

/** Work the learner is waiting for. It can be cancelled, or handed to the built-in teacher. */
interface Job {
  all: AbortController
  ai: AbortController
}

/** Never resolves; fails once the signal says stop. */
const stopping = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => {
    const stop = () => reject(new Stopped())
    if (signal.aborted) stop()
    else signal.addEventListener('abort', stop, { once: true })
  })

/** Runs an AI request; its errors come back in plain words. */
async function viaAi<T>(task: (ai: Awaited<ReturnType<typeof aiTeacher>>) => Promise<T>): Promise<T> {
  let ai
  try {
    ai = await aiTeacher()
  } catch {
    throw new AiFailure('The AI teacher could not be loaded. Check your internet connection.')
  }
  try {
    return await task(ai)
  } catch (e) {
    throw new AiFailure(ai.friendlyError(e))
  }
}

const message = (e: unknown) => {
  if (!(e instanceof Error) || !e.message) return 'Something went wrong. Please try again.'
  if (/dynamically imported module|importing a module script|module script failed/i.test(e.message)) return 'Part of the app could not be loaded. Check your internet connection and reload the page.'
  return e.message
}

export default function App() {
  const prefs = loadPrefs()
  const [providerId, setProviderId] = useState<ProviderId>(loadProvider)
  const initialKey = loadKey(providerId)
  const [apiKey, setApiKey] = useState(initialKey.key)
  const [remember, setRemember] = useState(initialKey.remember)
  const [model, setModel] = useState<string>(() => loadModel(providerId))
  const [chosenTeacher, setTeacher] = useState<Teacher | undefined>(prefs.teacher)
  const [level, setLevel] = useState<string>(prefs.level ?? LEVELS[0])
  const [voiceName, setVoiceName] = useState<string | undefined>(prefs.voiceName)
  const [aiVoicePref, setAiVoicePref] = useState<string | undefined>(prefs.aiVoice)
  const [savedGeminiKey, setSavedGeminiKey] = useState(() => loadKey('gemini').key)
  // The natural voice needs a Gemini key: the lesson key when Gemini teaches, otherwise a saved one.
  const voiceKey = providerId === 'gemini' ? apiKey : savedGeminiKey
  const aiVoice = aiVoicePref !== undefined ? aiVoicePref || undefined : voiceKey ? DEFAULT_AI_VOICE : undefined
  const [showSettings, setShowSettings] = useState(false)

  const [stage, setStage] = useState<Stage>('home')
  const [draft, setDraft] = useState<Source[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [course, setCourse] = useState<Course | null>(null)
  const [topic, setTopic] = useState<string | null>(null)
  const [focus, setFocus] = useState('')
  const [customTopic, setCustomTopic] = useState('')

  const [busy, setBusy] = useState<string | null>(null)
  /** Lessons that are being written right now, as courseId|topic. */
  const [generating, setGenerating] = useState<string[]>([])
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Something to know that is not a problem, such as the built-in teacher stepping in. */
  const [notice, setNotice] = useState('')
  const [retry, setRetry] = useState<{ again: () => void } | null>(null)
  const [spent, setSpent] = useState(0)
  const [activity, setActivity] = useState('')
  /** Set when a backup model answers because the chosen one is busy. */
  const [takeover, setTakeover] = useState('')
  /** The AI is at work and the built-in teacher could do the same job. */
  const [canStepIn, setCanStepIn] = useState(false)
  const current = useRef<Job | null>(null)

  const settings: TutorSettings = { provider: providerId, apiKey, model, level }
  const progress: TopicProgress | null = course && topic ? (course.topics[topic] ?? null) : null

  /** The course on screen, for work that finishes later. */
  const open = useRef<Course | null>(null)
  /** A changed course that is not stored yet. */
  const unsaved = useRef<Course | null>(null)

  const flush = () => {
    const c = unsaved.current
    if (!c) return
    unsaved.current = null
    listFirst(c)
    saveCourse(c).then((ok) => {
      if (!ok) setNotice('This browser could not save your progress. Its storage may be full or turned off.')
    })
  }
  const listFirst = (c: Course) =>
    setCourses((all) => [{ ...c, material: light(c.material), updatedAt: Date.now() }, ...all.filter((x) => x.id !== c.id)])

  /** Shows a course without counting that as a change. */
  const show = (c: Course | null) => {
    flush()
    open.current = c
    setCourse(c)
  }

  /** Changes a course, whether it is still on screen or not. */
  const changeById = (id: string, change: (c: Course) => Course) => {
    if (open.current?.id === id) {
      const next = change(open.current)
      if (next === open.current) return
      open.current = next
      unsaved.current = next
      setCourse(next)
    } else changeCourse(id, change).then((c) => c && listFirst(c)).catch(() => {})
  }

  // Load the saved library, and reopen the last course after a page refresh.
  useEffect(() => {
    let gone = false
    ;(async () => {
      setCourses(await listCourses())
      const id = lastCourseId()
      const last = id ? await loadCourse(id).catch(() => null) : null
      if (last && !gone && !open.current) {
        open.current = last
        setCourse(last)
        setStage('outline')
      }
    })()
    return () => {
      gone = true
    }
  }, [])

  const newJob = (): Job => ({ all: new AbortController(), ai: new AbortController() })
  const cancel = () => {
    current.current?.all.abort()
    current.current?.ai.abort()
  }
  /** Stops the AI only; the built-in teacher goes on from there. */
  const stepIn = () => current.current?.ai.abort()

  /** Runs an AI request and shows how it is going. */
  const withAi = <T,>(job: Job, task: (ai: Awaited<ReturnType<typeof aiTeacher>>, settings: TutorSettings) => Promise<T>): Promise<T> => {
    const { signal } = job.ai
    const work = viaAi((ai) => {
      ai.onUsage((dollars) => setSpent((s) => s + dollars))
      ai.onActivity((a) => {
        if (signal.aborted) return
        if (a.kind === 'switching') {
          setTakeover(`${a.from} is busy right now, so ${a.to} is answering instead.`)
          setActivity('')
          return
        }
        setActivity(
          a.kind === 'thinking'
            ? 'The AI is thinking...'
            : a.kind === 'writing'
              ? `Writing... (${a.chars} characters so far)`
              : a.kind === 'retrying'
                ? `The AI service is busy. Trying again${a.of > 1 ? ` (${a.attempt} of ${a.of})` : ''}...`
                : 'Connected. Waiting for the AI...',
        )
      })
      return task(ai, { ...settings, signal })
    })
    return Promise.race([work, stopping(signal)])
  }

  // Save the course shortly after it changes, and at once when the page is left.
  const flushLater = useRef(flush)
  useEffect(() => {
    flushLater.current = flush
  })
  useEffect(() => {
    if (!unsaved.current) return
    const t = setTimeout(() => flushLater.current(), 300)
    return () => clearTimeout(t)
  }, [course])
  useEffect(() => {
    const leave = () => {
      if (document.visibilityState === 'hidden') flushLater.current()
    }
    const go = () => flushLater.current()
    document.addEventListener('visibilitychange', leave)
    window.addEventListener('pagehide', go)
    return () => {
      document.removeEventListener('visibilitychange', leave)
      window.removeEventListener('pagehide', go)
    }
  }, [])

  // Escape closes the settings.
  useEffect(() => {
    if (!showSettings) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setShowSettings(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showSettings])

  const updateSettings = (next: Partial<SettingsValue>) => {
    // Keep the AI fields in view while the key or provider is being changed.
    if ((next.apiKey !== undefined || next.provider) && !next.teacher) setTeacher(teacher)
    if (next.teacher) {
      setTeacher(next.teacher)
      savePrefs({ teacher: next.teacher })
    }
    if (next.provider && next.provider !== providerId) {
      setSavedGeminiKey(loadKey('gemini').key)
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
    if (next.apiKey !== undefined && providerId === 'gemini') setSavedGeminiKey(next.apiKey)
    if (next.voiceKey !== undefined) {
      setSavedGeminiKey(next.voiceKey)
      saveKey('gemini', next.voiceKey, rem)
    }
    if (next.aiVoice !== undefined) {
      setAiVoicePref(next.aiVoice)
      savePrefs({ aiVoice: next.aiVoice })
    }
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

  const keyLooksValid = providerInfo(providerId).looksValid(apiKey) && !!model
  // With a key the AI writes the lessons, unless the learner chose otherwise.
  const teacher: Teacher = chosenTeacher ?? (keyLooksValid ? 'ai' : 'builtin')
  const useAi = teacher === 'ai' && keyLooksValid
  const simple = level === LEVELS[0] || level === LEVELS[1]
  const beginner = level === LEVELS[0]

  const fail = (e: unknown, again: () => void) => {
    if (e instanceof Stopped) return
    setError(message(e))
    setRetry({ again })
  }
  const quiet = () => {
    setError(null)
    setRetry(null)
    setNotice('')
    setActivity('')
    setTakeover('')
  }

  const run = async (label: string, task: (job: Job, status: (text: string) => void) => Promise<void>, again: () => void) => {
    quiet()
    setBusy(label)
    const job = newJob()
    current.current = job
    const { signal } = job.all
    try {
      await Promise.race([task(job, (text) => !signal.aborted && setBusy(text)), stopping(signal)])
    } catch (e) {
      fail(e, again)
    } finally {
      setBusy(null)
      setCanStepIn(false)
    }
  }

  const goHome = () => {
    show(null)
    rememberLastCourse(null)
    setTopic(null)
    setStage('home')
  }

  const enter = (c: Course) => {
    show(c)
    rememberLastCourse(c.id)
    setTopic(null)
    setFocus('')
    setCustomTopic('')
    setStage('outline')
    window.scrollTo(0, 0)
  }

  const openSaved = (id: string) =>
    run(
      'Opening the course...',
      async (job) => {
        const c = await loadCourse(id)
        if (!c) throw new Error('This course could not be opened.')
        if (!job.all.signal.aborted) enter(c)
      },
      () => openSaved(id),
    )

  /** Starts a new course and opens it. */
  const begin = (job: Job, p: { title: string; material: Material; outline: Course['outline']; readyId?: string }) => {
    job.all.signal.throwIfAborted()
    const now = Date.now()
    const c: Course = { id: newId(), title: p.title, material: p.material, outline: p.outline, topics: {}, createdAt: now, updatedAt: now, ...(p.readyId && { readyId: p.readyId }) }
    enter(c)
    unsaved.current = c
    flush()
    return c
  }

  const openReady = (id: string) => {
    const saved = courses.find((c) => c.readyId === id)
    if (saved) return openSaved(saved.id)
    return run('Opening the course...', async (job) => void begin(job, await (await builtin()).readyPlan(id)), () => openReady(id))
  }

  const start = (sources: Source[]) => {
    if (teacher === 'ai' && !keyLooksValid) {
      setRetry(null)
      setError('Add your AI key below first, or choose the built-in teacher, which needs no key.')
      return
    }
    return run(
      hasLinks({ sources }) ? 'Reading your links...' : 'Planning your lessons...',
      async (job, status) => {
        const tutor = await builtin()
        const material = await applyPageRanges({ sources })
        // Ready-made courses and maths problems never need the AI.
        const instant = await tutor.instantPlan(material)
        if (instant || !useAi) {
          const p = instant ?? (await tutor.plan(material, simple, status))
          const saved = p.readyId && courses.find((c) => c.readyId === p.readyId)
          if (saved) {
            const c = await loadCourse(saved.id)
            if (c && !job.all.signal.aborted) enter(c)
          } else {
            const c = begin(job, p)
            // One lesson only: no need to choose.
            if (p.outline.topics.length === 1) await teach(p.outline.topics[0].title, { course: c })
          }
        } else {
          // Links and PDFs are read here when possible; the AI only gets what is left.
          let ready = await tutor.readLinks(material, status, false)
          ready = await readPdfText(ready, status).catch(() => ready)
          status('Planning the topics...')
          const headings = tutor.outlineFromHeadings(ready)
          if (headings) begin(job, { title: headings.title, material: ready, outline: headings })
          else {
            setCanStepIn(true)
            begin(
              job,
              await withAi(job, async (ai, settings) => {
                const all = hasLinks(ready) ? await ai.fetchLinks(settings, ready, status) : ready
                status('Planning the topics...')
                const outline = await ai.makeOutline(settings, all)
                return { title: outline.title, material: all, outline }
              }).catch(async (e) => {
                setCanStepIn(false)
                setActivity('')
                const p = await tutor.plan(ready, simple, status).catch((own) => {
                  throw e instanceof Stopped ? own : e
                })
                if (!(e instanceof Stopped)) setNotice(`${message(e)} The built-in teacher planned this course instead.`)
                return p
              }),
            )
          }
        }
        setDraft([])
      },
      () => start(sources),
    )
  }

  const updateTopic = (key: string, change: (p: TopicProgress) => TopicProgress) => {
    const id = open.current?.id
    if (id) changeById(id, (c) => (c.topics[key] ? { ...c, topics: { ...c.topics, [key]: change(c.topics[key]) } } : c))
  }

  const openTopic = (name: string) => {
    setTopic(name)
    setStage('lesson')
  }

  /** Ready-made lessons get better with the app: one that is not half way through is replaced by its newest version. */
  const refresh = async (target: Course, name: string, saved: TopicProgress) => {
    if (saved.by !== 'ready' || (saved.index > 0 && !saved.done)) return
    const now = await (await builtin()).instantLesson(target, name, beginner)
    if (!now || now.by !== 'ready') return
    const size = (p: { lesson: Lesson; more?: Page[] }) => JSON.stringify([...p.lesson.pages, ...(p.more ?? [])])
    if (size(now) === size(saved)) return
    changeById(target.id, (c) => ({
      ...c,
      topics: { ...c.topics, [name]: { ...saved, lesson: now.lesson, pages: now.lesson.pages, index: 0, more: now.more, quiz: undefined, written: Date.now() } },
    }))
  }

  /** Adds the boards with more detail to the end of the lesson and goes there. */
  const goDeeper = () => {
    if (!topic) return
    updateTopic(topic, ({ more = [], ...p }) => ({ ...p, lesson: { ...p.lesson, pages: [...p.lesson.pages, ...more] }, pages: [...p.pages, ...more], index: p.pages.length }))
  }

  /** Opens a lesson, writing it first when it does not exist yet or when `again` asks for a new one from the AI. */
  const teach = async (name: string, opts: { again?: boolean; course?: Course } = {}) => {
    const target = opts.course ?? open.current
    if (!target) return
    const key = `${target.id}|${name}`
    if (generating.includes(key)) return openTopic(name)
    const saved = target.topics[name]
    if (saved && !opts.again) {
      await refresh(target, name, saved).catch(() => {})
      return openTopic(name)
    }
    quiet()
    setBusy(`Preparing the lesson on "${name}"...`)
    setGenerating((all) => [...all, key])
    const job = newJob()
    current.current = job
    const status = (text: string) => !job.all.signal.aborted && setBusy(text)
    let started = false
    const place = (lesson: Lesson, by: TopicProgress['by'], more?: Page[]) => {
      if (job.all.signal.aborted) return
      const fresh = !started
      changeById(target.id, (c) => {
        const prev = c.topics[name]
        const next: TopicProgress =
          prev && !fresh
            ? { ...prev, lesson, pages: mergePages(lesson.pages, prev.pages) }
            : { lesson, pages: lesson.pages, index: 0, qa: [], by, written: Date.now(), ...(more && { more }) }
        const listed = c.outline.topics.some((t) => t.title === name)
        const outline = listed ? c.outline : { ...c.outline, topics: [...c.outline.topics, { title: name, description: OWN_TOPIC }] }
        return { ...c, outline, topics: { ...c.topics, [name]: next } }
      })
      if (started) return
      started = true
      // The learner may have gone elsewhere meanwhile.
      if (open.current?.id === target.id) openTopic(name)
      setBusy(null)
    }
    try {
      const tutor = await builtin()
      const instant = opts.again ? null : await tutor.instantLesson(target, name, beginner)
      if (instant) return place(instant.lesson, instant.by, instant.more)
      let problem: unknown = null
      if (useAi || opts.again) {
        try {
          setCanStepIn(!opts.again)
          return place(
            await withAi(job, (ai, settings) =>
              ai.makeLesson(settings, target.material, name, focus, (title, language, pages) => !job.ai.signal.aborted && place({ title, language, pages }, 'ai')),
            ),
            'ai',
          )
        } catch (e) {
          // Keep the boards that did arrive, or the lesson there was; "Try again" writes it once more.
          if (started || opts.again || job.all.signal.aborted) throw e
          problem = e instanceof Stopped ? null : e
          setCanStepIn(false)
          setActivity('')
          setTakeover('')
        }
      }
      try {
        const { lesson, by, more } = await Promise.race([tutor.writeLesson(target, name, { simple, beginner }, status), stopping(job.all.signal)])
        place(lesson, by, more)
        if (problem) setNotice(`${message(problem)} The built-in teacher gives this lesson instead.`)
      } catch (e) {
        throw problem ?? e
      }
    } catch (e) {
      fail(e, () => teach(name, useAi || opts.again ? { again: true } : {}))
    } finally {
      if (current.current === job) {
        setBusy(null)
        setCanStepIn(false)
      }
      setGenerating((all) => all.filter((x) => x !== key))
    }
  }

  /** Puts a board right after the current one and moves to it. */
  const insertPage = (page: LessonPage) => {
    if (!topic) return
    updateTopic(topic, (p) => {
      const at = p.index + 1
      return { ...p, pages: [...p.pages.slice(0, at), page, ...p.pages.slice(at)], index: at }
    })
  }

  const ask = async (question: string): Promise<boolean> => {
    if (!course || !progress || !topic) return false
    quiet()
    setAsking(true)
    try {
      const own = async () => (await builtin()).answer(course, progress, question, teacher === 'builtin' && keyLooksValid)
      const page = useAi
        ? await withAi(newJob(), (ai, settings) => ai.answerQuestion(settings, course.material, progress.lesson, progress.pages[progress.index], question, progress.qa)).catch((e) => {
            setNotice(`${message(e)} The built-in teacher answered instead.`)
            return own()
          })
        : await own()
      if (open.current?.id !== course.id) return false
      const reply = page.beats.map((b) => b.say).join(' ')
      updateTopic(topic, (p) => ({ ...p, qa: [...p.qa, { question, reply }] }))
      insertPage({ ...page, question, check: '' })
      return true
    } catch (e) {
      fail(e, () => ask(question))
      return false
    } finally {
      setAsking(false)
    }
  }

  const answerCheck = async (option: number): Promise<boolean> => {
    if (!progress) return false
    const current = progress.pages[progress.index]
    const { feedbackBoard } = await import('./lib/teacher/lesson')
    const { page, verdict } = feedbackBoard(current, option)
    insertPage({ ...page, question: `Your answer: ${current.options?.[option] ?? ''}`, verdict, check: '' })
    return true
  }

  const openQuiz = () => {
    if (!progress || !topic) return
    if (progress.quiz) return setStage('quiz')
    const key = topic
    return run(
      'Preparing the quiz...',
      async () => {
        const { lesson, pages } = progress
        const own = lesson.quiz?.questions.length ? lesson.quiz : null
        const quiz = own ?? (await import('./lib/teacher/lesson')).quizFromPages(lesson.title, pages.filter((p) => !p.question && !p.verdict), lesson.language || 'en')
        updateTopic(key, (p) => ({ ...p, quiz: quiz.summary.length ? quiz : { ...quiz, summary: lesson.quiz?.summary ?? [] } }))
        setStage('quiz')
      },
      () => openQuiz(),
    )
  }

  const backUp = () =>
    run(
      'Collecting your lessons...',
      async (job) => {
        flush()
        const { makeBackup } = await import('./lib/backup')
        const { name, blob, count } = await makeBackup()
        if (job.all.signal.aborted) return
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 10_000)
        setNotice(`Saved ${count} ${count === 1 ? 'course' : 'courses'} as ${name}.`)
      },
      backUp,
    )

  const restore = (file: File) =>
    run(
      'Bringing your lessons back...',
      async () => {
        const { restoreBackup } = await import('./lib/backup')
        const { added, kept } = await restoreBackup(await file.text())
        setCourses(await listCourses())
        const s = (n: number) => `${n} ${n === 1 ? 'course' : 'courses'}`
        setNotice(added ? `Restored ${s(added)}.${kept ? ` ${s(kept)} here ${kept === 1 ? 'was' : 'were'} already up to date.` : ''}` : 'Everything in this backup is here already.')
        window.scrollTo(0, 0)
      },
      () => restore(file),
    )

  // The Back button of the phone goes up one screen: quiz, lesson, topics, home.
  const depth = STAGES.indexOf(stage)
  useBackButton(depth + (showSettings ? 1 : 0), (to) => {
    setShowSettings(false)
    if (busy) cancel()
    if (to === 0) {
      if (stage !== 'home') goHome()
    } else if (to < depth) setStage(STAGES[to])
  })

  const upcoming = (() => {
    if (!course || !topic) return null
    const at = course.outline.topics.findIndex((t) => t.title === topic)
    return at >= 0 ? (course.outline.topics[at + 1]?.title ?? null) : null
  })()

  const draftBytes = materialBytes({ sources: draft })
  const tooManyPages = draft.some((s) => {
    if (s.kind !== 'pdf' || !s.pages) return false
    try {
      return (s.range?.trim() ? parseRange(s.range, s.pages).length : s.pages) > MAX_PAGES
    } catch {
      return true
    }
  })
  const read = course?.material.sources.filter((s) => s.kind === 'text' && s.url) ?? []

  return (
    <div className={`app ${stage === 'lesson' ? 'in-lesson' : ''}`}>
      {stage !== 'lesson' && (
      <header className="topbar">
        <button className="brand" onClick={goHome} aria-label="Whiteboard Tutor home">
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
      )}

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

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button className="link" onClick={() => setNotice('')}>
            OK
          </button>
        </div>
      )}

      {stage === 'home' && (
        <section className="setup">
          <div className="hero">
            <h1>Learn anything on a whiteboard</h1>
            <p>Pick a topic or bring your own slides and notes. The teacher explains it step by step, writing and drawing as it goes.</p>
          </div>
          <Library
            courses={courses}
            onOpen={(c) => openSaved(c.id)}
            onDelete={async (c) => {
              if (unsaved.current?.id === c.id) unsaved.current = null
              setCourses((all) => all.filter((x) => x.id !== c.id))
              await deleteCourse(c.id).catch(() => setNotice('This course could not be deleted.'))
            }}
          />
          <div className="card">
            <h2>What do you want to learn?</h2>
            <Upload
              sources={draft}
              ai={teacher === 'ai'}
              busy={!!busy}
              onChange={setDraft}
              onStart={start}
              onError={(m) => {
                setRetry(null)
                setError(m)
              }}
            />
            {teacher === 'ai' && draftBytes > BIG_MATERIAL && (
              <p className="hint warn">
                This is a lot of material (about {(draftBytes / 1024 / 1024).toFixed(0)} MB). Each lesson re-reads it, so it may cost more.
                Splitting it into chapters is cheaper and faster.
              </p>
            )}
            {draft.length > 0 && (
              <button className="primary big start" disabled={tooManyPages || !!busy} onClick={() => start(draft)}>
                Start learning
              </button>
            )}
          </div>
          <ReadyMade courses={courses} onOpen={openReady} />
          <div className="card">
            <h2>Your teacher</h2>
            <Settings teacher={teacher} provider={providerId} apiKey={apiKey} remember={remember} model={model} level={level} onChange={updateSettings} />
            {teacher === 'ai' && !keyLooksValid && apiKey && (
              <p className="hint bad">
                That doesn't look like a valid {providerInfo(providerId).keyLabel} (it should look like {providerInfo(providerId).keyPlaceholder}).
              </p>
            )}
          </div>
          <Backup any={courses.length > 0} busy={!!busy} onSave={backUp} onRestore={restore} />
        </section>
      )}

      {stage === 'outline' && course && (
        <section className="outline">
          <button className="link back" onClick={goHome}>
            ← Home
          </button>
          <h1>{course.outline.title}</h1>
          <p className="summary">{course.outline.summary}</p>
          <p className="hint">
            {course.readyId
              ? 'Ready-made lessons'
              : read.length
                ? read.map((s, i) => (
                    <span key={i}>
                      {i ? ', ' : 'From: '}
                      <a href={s.kind === 'text' ? s.url : undefined} target="_blank" rel="noreferrer">
                        {s.name}
                      </a>
                      {/wikipedia/i.test((s.kind === 'text' && s.url) || '') && ' (CC BY-SA)'}
                    </span>
                  ))
                : `From: ${materialTitle(course.material)}`}
          </p>
          {useAi && (
          <label className="field">
            <span>Anything you want the tutor to focus on? (optional)</span>
            <input
              placeholder="e.g. more examples, exam tips, the intuition behind the formulas"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
          </label>
          )}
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
              const name = customTopic.trim().replace(/\s+/g, ' ')
              if (!name) return
              setCustomTopic('')
              // The same topic in other letters is not a new one.
              teach(course.outline.topics.find((t) => t.title.toLowerCase() === name.toLowerCase())?.title ?? name)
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

      {stage === 'lesson' && course && progress && progress.pages.length > 0 && topic && (
        <LessonPlayer
          key={`${course.id}|${topic}|${progress.written ?? 0}`}
          progress={progress}
          generating={generating.includes(`${course.id}|${topic}`)}
          asking={asking}
          voiceName={voiceName}
          aiVoice={aiVoice}
          voiceKey={voiceKey}
          spent={spent}
          onIndex={(i) => updateTopic(topic, (p) => ({ ...p, index: i }))}
          onAsk={ask}
          onAnswerCheck={answerCheck}
          onQuiz={openQuiz}
          onDone={() => updateTopic(topic, (p) => (p.done ? p : { ...p, done: true }))}
          onNextTopic={upcoming ? () => teach(upcoming) : undefined}
          onDeeper={progress.more?.length ? goDeeper : undefined}
          onRewrite={keyLooksValid ? () => teach(topic, { again: true }) : undefined}
          onExit={() => setStage('outline')}
          onSettings={() => setShowSettings(true)}
        />
      )}

      {stage === 'quiz' && progress?.quiz && topic && (
        <QuizView
          title={progress.lesson.title}
          quiz={progress.quiz}
          onFinish={(right, total) => updateTopic(topic, (p) => ({ ...p, quizScore: { right, total }, done: true }))}
          onBack={() => setStage('lesson')}
          next={upcoming}
          onNext={() => (upcoming ? teach(upcoming) : setStage('outline'))}
        />
      )}

      {busy && (
        <div className="overlay" role="status" aria-live="polite">
          <div className="loader">
            <div className="scribble" aria-hidden />
            <p>{busy}</p>
            {activity && <p className="activity">{activity}</p>}
            {takeover && <p className="activity">{takeover}</p>}
            <small>
              {!canStepIn ? 'Just a moment.' : generating.length ? 'The lesson starts as soon as the first board is ready.' : 'This can take up to a minute.'}
            </small>
            <div className="loader-actions">
              {canStepIn && <button onClick={stepIn}>Use the built-in teacher now</button>}
              <button className="link" onClick={cancel}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="overlay" onClick={() => setShowSettings(false)}>
          <div className="card modal" role="dialog" aria-label="Settings" onClick={(e) => e.stopPropagation()}>
            <h2>Settings</h2>
            <Settings
              teacher={teacher}
              provider={providerId}
              apiKey={apiKey}
              remember={remember}
              model={model}
              level={level}
              voiceName={voiceName}
              aiVoice={aiVoice}
              voiceKey={voiceKey}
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

/** Puts the lesson's boards in place of the streamed ones, keeping the boards the learner added where they were. */
function mergePages(lessonPages: Page[], current: LessonPage[]): LessonPage[] {
  const result: LessonPage[] = []
  let n = 0
  for (const p of current) {
    if (p.question || p.verdict) result.push(p)
    else if (n < lessonPages.length) {
      const fresh = lessonPages[n++]
      // Keep the same object when nothing changed, so the board on screen is not redrawn.
      result.push(JSON.stringify(fresh) === JSON.stringify(p) ? p : fresh)
    }
  }
  return [...result, ...lessonPages.slice(n)]
}
