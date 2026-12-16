import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { actionMs, boardSize, speechMs, type BoardSize } from '../lib/board'
import type { TopicProgress } from '../lib/library'
import { downloadNotes } from '../lib/notes'
import type { Beat, Page } from '../lib/schema'
import { pickVoice, speakDevice, speechSupported, unlockSpeech, useVoices, type Speech } from '../lib/speech'
import { loadPrefs, savePrefs } from '../lib/storage'
import { Board } from './board/Board'
import { BackIcon, CaptionsIcon, HandIcon, MicIcon, MoreIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon, SoundIcon } from './icons'
import { MathText } from './MathText'

interface Props {
  progress: TopicProgress
  /** True while later boards are still being written. */
  generating: boolean
  /** True while the teacher prepares an answer or feedback. */
  asking: boolean
  voiceName?: string
  spent: number
  onIndex: (i: number) => void
  /** Resolve true once the answer board has been added after the current one. */
  onAsk: (question: string) => Promise<boolean>
  onAnswerCheck: (answer: string) => Promise<boolean>
  onQuiz: () => void
  onExit: () => void
  onSettings: () => void
}

const PACES = [
  { value: 0.85, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.2, label: 'Fast' },
]
/** The voice starts a moment before the marker moves. */
const LEAD_MS = 180
/** A short breath between beats. */
const GAP_MS = 380
/** How long a finished board stays up before it is wiped. */
const END_MS = 1700
const ERASE_MS = 750
/** Frame and marker tray around the board, in px. */
const FRAME = 12

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const isExtra = (p: { question?: string; verdict?: string }) => !!(p.question || p.verdict)
/** The next (or previous) board of the lesson itself, skipping boards added for questions and feedback. */
function lessonBoard(pages: TopicProgress['pages'], from: number, step: 1 | -1): number {
  for (let j = from + step; j >= 0 && j < pages.length; j += step) if (!isExtra(pages[j])) return j
  return -1
}
const voiceRate = (pace: number) => 0.45 + 0.55 * pace
const pageKey = (p: Page) => `${p.title}|${p.check}|${p.beats.length}`

/** The board action takes at least its natural time, stretched toward the spoken sentence so both run together. */
function beatMs(beat: Beat, talkMs: number, pace: number): number {
  const base = actionMs(beat) / pace
  if (base <= 0) return 0
  return Math.max(base, Math.min(talkMs * 0.7, base * 1.8))
}

interface Position {
  page: number
  beat: number
  t: number
}

type Panel = 'ask' | 'check' | 'end' | 'menu' | null

interface Recognizer {
  lang: string
  interimResults: boolean
  start(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}
const Recognition = (() => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
})()

/** Speak instead of typing, where the browser can listen. */
function useDictation(lang: string, onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const rec = useRef<Recognizer | null>(null)
  useEffect(() => () => rec.current?.abort(), [])
  const toggle = () => {
    if (!Recognition) return
    if (rec.current) {
      rec.current.abort()
      rec.current = null
      setListening(false)
      return
    }
    const r = new Recognition()
    r.lang = lang
    r.interimResults = true
    r.onresult = (e) => {
      let text = ''
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0]?.transcript ?? ''
      onText(text)
    }
    r.onend = r.onerror = () => {
      rec.current = null
      setListening(false)
    }
    rec.current = r
    setListening(true)
    r.start()
  }
  return { supported: !!Recognition, listening, toggle }
}

/** The lesson as a live classroom board: the teacher talks, writes, draws and points, beat by beat. */
export function LessonPlayer({ progress, generating, asking, voiceName, spent, onIndex, onAsk, onAnswerCheck, onQuiz, onExit, onSettings }: Props) {
  const { lesson, pages } = progress
  const index = clamp(progress.index, 0, pages.length - 1)
  const page = pages[index]
  const lang = lesson.language || 'en'

  const prefs = useMemo(() => loadPrefs(), [])
  const [voiceOn, setVoiceOn] = useState(prefs.voiceOn ?? true)
  const [captionsOn, setCaptionsOn] = useState(prefs.captions ?? false)
  const [pace, setPace] = useState(prefs.pace ?? 1)
  const [ttsFailed, setTtsFailed] = useState(false)
  const voices = useVoices()
  const voice = useMemo(() => pickVoice(voices, lang, voiceName), [voices, lang, voiceName])
  const speaking = voiceOn && speechSupported && !ttsFailed
  const showCaptions = captionsOn || !speaking

  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [pos, setPosState] = useState<Position>({ page: index, beat: 0, t: 0 })
  const posRef = useRef(pos)
  const setPos = useCallback((p: Position) => {
    posRef.current = p
    setPosState(p)
  }, [])
  const cur = pos.page === index ? pos : { page: index, beat: 0, t: 0 }
  const atEnd = !!page && cur.beat >= page.beats.length
  const [runKey, setRunKey] = useState(0)
  const [erasing, setErasing] = useState(false)
  const [caption, setCaption] = useState('')
  const [panel, setPanel] = useState<Panel>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [printing, setPrinting] = useState(false)

  const pagesRef = useRef(pages)
  const checked = useRef(new Set<string>())
  /** Where to go back to after answering a question. */
  const returnTo = useRef<{ key: string; beat: number } | null>(null)
  const resumeAfterAsk = useRef(false)
  const sideSpeech = useRef<Speech | null>(null)
  const eraseTimer = useRef(0)
  useLayoutEffect(() => {
    pagesRef.current = pages
  }, [pages])

  // Fit the board to the space it has.
  const stageRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const size = boardSize(box.w - FRAME * 2, box.h - FRAME * 2)

  const speakAside = useCallback(
    (text: string) => {
      sideSpeech.current?.stop()
      sideSpeech.current = speaking ? speakDevice(text, voiceRate(pace), voice, lang) : null
    },
    [speaking, pace, voice, lang],
  )

  // Play the beats of the current board: say the sentence while the marker does the board action.
  useEffect(() => {
    if (!started || !playing || erasing) return
    const pg = pagesRef.current[index]
    if (!pg) return
    const from0 = posRef.current.page === index ? posRef.current : { page: index, beat: 0, t: 0 }
    if (from0.beat >= pg.beats.length) return
    let cancelled = false
    let speech: Speech | null = null
    let raf = 0
    const timers: number[] = []
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms))
      })
    const animate = (beat: number, from: number, ms: number) =>
      new Promise<void>((resolve) => {
        const t0 = performance.now() - from * ms
        const frame = (now: number) => {
          if (cancelled) return
          const t = ms <= 0 ? 1 : Math.min(1, (now - t0) / ms)
          setPos({ page: index, beat, t })
          if (t < 1) raf = requestAnimationFrame(frame)
          else resolve()
        }
        raf = requestAnimationFrame(frame)
      })
    ;(async () => {
      sideSpeech.current?.stop()
      for (let b = from0.beat; b < pg.beats.length; b++) {
        if (cancelled) return
        const beat = pg.beats[b]
        const from = b === from0.beat ? from0.t : 0
        const talkMs = speechMs(beat.say) / pace
        setCaption(beat.say)
        setPos({ page: index, beat: b, t: from })
        let heard: Promise<unknown>
        if (speaking) {
          speech = speakDevice(beat.say, voiceRate(pace), voice, lang)
          heard = speech.done.then((how) => {
            if (how === 'failed' && !cancelled) setTtsFailed(true)
          })
        } else {
          heard = sleep(Math.max(1400, talkMs * 1.15))
        }
        if (from === 0) await sleep(LEAD_MS)
        await animate(b, from, beatMs(beat, talkMs, pace))
        await heard
        if (cancelled) return
        await sleep(GAP_MS / pace)
      }
      if (!cancelled) setPos({ page: index, beat: pg.beats.length, t: 0 })
    })()
    return () => {
      cancelled = true
      speech?.stop()
      cancelAnimationFrame(raf)
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [started, playing, erasing, index, runKey, speaking, pace, voice, lang, setPos])

  const goTo = useCallback(
    (i: number, opts: { beat?: number; erase?: boolean } = {}) => {
      const all = pagesRef.current
      if (i < 0 || i >= all.length) return
      sideSpeech.current?.stop()
      setPanel(null)
      window.clearTimeout(eraseTimer.current)
      const finish = () => {
        setErasing(false)
        setPos({ page: i, beat: opts.beat ?? 0, t: 0 })
        setRunKey((k) => k + 1)
        onIndex(i)
        setStarted(true)
        setPlaying(true)
      }
      if (opts.erase !== false && posRef.current.beat > 0) {
        setErasing(true)
        eraseTimer.current = window.setTimeout(finish, ERASE_MS)
      } else finish()
    },
    [onIndex, setPos],
  )
  useEffect(() => () => window.clearTimeout(eraseTimer.current), [])

  // At the end of a board: ask its check question, go back after an answer, wipe and move on, or finish.
  useEffect(() => {
    if (!started || !playing || !atEnd || erasing || !page) return
    if (page.check?.trim() && !page.question && !page.verdict && !checked.current.has(pageKey(page))) {
      setPlaying(false)
      setPanel('check')
      setCaption(page.check)
      speakAside(page.check)
      return
    }
    const back = returnTo.current
    if (page.question && back) {
      const j = pages.findIndex((p) => pageKey(p) === back.key)
      returnTo.current = null
      if (j >= 0) {
        const t = window.setTimeout(() => goTo(j, { beat: back.beat }), END_MS / pace)
        return () => window.clearTimeout(t)
      }
    }
    const following = lessonBoard(pages, index, 1)
    if (following >= 0) {
      const t = window.setTimeout(() => goTo(following), END_MS / pace)
      return () => window.clearTimeout(t)
    }
    if (generating) return
    setPlaying(false)
    setPanel('end')
  }, [started, playing, atEnd, erasing, page, index, pages, generating, pace, goTo, speakAside])

  useEffect(() => () => sideSpeech.current?.stop(), [])

  // Keep the phone's screen on while the lesson plays.
  useEffect(() => {
    if (!playing || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let released = false
    navigator.wakeLock
      .request('screen')
      .then((l) => {
        if (released) l.release().catch(() => {})
        else lock = l
      })
      .catch(() => {})
    return () => {
      released = true
      lock?.release().catch(() => {})
    }
  }, [playing])

  const start = () => {
    unlockSpeech()
    setStarted(true)
    setPlaying(true)
    setPanel(null)
  }

  const restartBoard = () => goTo(index, { erase: cur.beat > 0 })

  const togglePlay = () => {
    if (!started) return start()
    if (panel === 'menu') return setPanel(null)
    if (panel === 'check' || panel === 'ask') return
    if (panel === 'end') return goTo(0)
    if (playing) {
      sideSpeech.current?.stop()
      setPlaying(false)
    } else setPlaying(true)
  }

  const prev = () => {
    const before = lessonBoard(pages, index, -1)
    if (cur.beat > 1 || before < 0) restartBoard()
    else goTo(before)
  }

  const following = lessonBoard(pages, index, 1)
  const next = () => {
    if (panel === 'check') checked.current.add(pageKey(page))
    if (following >= 0) goTo(following)
    else if (!generating) {
      sideSpeech.current?.stop()
      setPos({ page: index, beat: page.beats.length, t: 0 })
      setStarted(true)
      setPlaying(false)
      setPanel('end')
    }
  }

  const openAsk = () => {
    resumeAfterAsk.current = playing
    sideSpeech.current?.stop()
    setPlaying(false)
    setPanel('ask')
  }

  const closeAsk = () => {
    setPanel(null)
    if (resumeAfterAsk.current) setPlaying(true)
  }

  const submitAsk = async (e: FormEvent) => {
    e.preventDefault()
    const q = question.trim()
    if (!q || asking) return
    const here = { key: pageKey(page), beat: Math.min(cur.beat, page.beats.length) }
    const ok = await onAsk(q)
    if (!ok) return
    returnTo.current = here
    setQuestion('')
    setPanel(null)
    setStarted(true)
    setPlaying(true)
  }

  const submitCheck = async (e: FormEvent) => {
    e.preventDefault()
    const a = answer.trim()
    if (!a || asking) return
    const key = pageKey(page)
    const ok = await onAnswerCheck(a)
    if (!ok) return
    checked.current.add(key)
    setAnswer('')
    setPanel(null)
    setPlaying(true)
  }

  const skipCheck = () => {
    checked.current.add(pageKey(page))
    sideSpeech.current?.stop()
    setPanel(null)
    setPlaying(true)
  }

  const askMic = useDictation(lang, setQuestion)
  const answerMic = useDictation(lang, setAnswer)

  // Keyboard: space plays or pauses, arrows change boards, R starts the board again.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  useLayoutEffect(() => {
    keys.current = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape') {
        if (panel === 'ask') closeAsk()
        else if (panel === 'menu') setPanel(null)
        return
      }
      if (typing) return
      if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault()
        togglePlay()
      } else if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'r' || e.key === 'R') restartBoard()
    }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Print every board, finished, with what the teacher said.
  useEffect(() => {
    if (!printing) return
    const done = () => setPrinting(false)
    window.addEventListener('afterprint', done)
    const t = window.setTimeout(() => window.print(), 500)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('afterprint', done)
    }
  }, [printing])

  const toggleVoice = () => {
    const on = !(voiceOn && !ttsFailed)
    setVoiceOn(on)
    setTtsFailed(false)
    savePrefs({ voiceOn: on })
    if (!on) sideSpeech.current?.stop()
    else unlockSpeech()
  }

  const toggleCaptions = () => {
    setCaptionsOn((c) => {
      savePrefs({ captions: !c })
      return !c
    })
  }

  if (!page) return null

  const lessonBoards = pages.filter((p) => !isExtra(p))
  const label = page.verdict
    ? 'Feedback on your answer'
    : page.question
      ? 'Your question'
      : `Board ${lessonBoards.indexOf(page) + 1} of ${lessonBoards.length}${generating ? '+' : ''}`
  const boardDone = (cur.beat + cur.t) / Math.max(1, page.beats.length)
  const waiting = started && playing && atEnd && following < 0 && generating
  const paused = started && !playing && !panel && !erasing && !asking

  return (
    <div className="player">
      <header className="player-head">
        <button className="icon-btn" onClick={onExit} aria-label="All topics">
          <BackIcon />
        </button>
        <div className="player-title">
          <strong>{lesson.title}</strong>
          <span>{label}</span>
        </div>
      </header>

      <div className="wb-stage" ref={stageRef}>
        {size.scale > 0 && (
          <div
            className={`wb-frame ${page.verdict ? `verdict-${page.verdict}` : ''}`}
            style={{ width: size.width * size.scale, height: size.height * size.scale }}
          >
            <div className={`wb-surface ${erasing ? 'erasing' : ''}`} onClick={togglePlay}>
              <Board key={`${index}-${pageKey(page)}`} page={page} beat={cur.beat} t={cur.t} size={size} />
              {erasing && <div className="wb-eraser" aria-hidden />}
            </div>

            {!started && (
              <button className="wb-start" onClick={start}>
                <span className="wb-start-btn">
                  <PlayIcon size={44} />
                </span>
                <strong>{cur.beat > 0 || index > 0 ? 'Continue the lesson' : 'Start the lesson'}</strong>
                <small>{speechSupported ? 'Turn your sound on' : 'This browser cannot speak, so the words appear under the board.'}</small>
              </button>
            )}
            {(asking || waiting || paused) && (
              <div className="wb-chip" role="status">
                {asking ? 'The teacher is thinking about your question...' : waiting ? 'Preparing the next board...' : 'Paused. Tap the board to continue.'}
              </div>
            )}
            {panel === 'end' && (
              <div className="wb-end">
                <h2>That's the lesson!</h2>
                <p>Check what stuck with a short quiz, or watch it again.</p>
                <div className="wb-end-actions">
                  <button className="primary" onClick={onQuiz}>
                    {progress.quizScore ? 'Review the quiz' : 'Take the quiz'}
                  </button>
                  <button onClick={() => goTo(0)}>Watch again</button>
                  <button onClick={onExit}>All topics</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showCaptions && started && caption && panel !== 'check' && (
        <p className="wb-captions" aria-live="polite">
          <MathText text={caption} />
        </p>
      )}
      {ttsFailed && voiceOn && (
        <p className="wb-note-line">The voice could not play on this device, so the words are shown instead. Tap the speaker to try again.</p>
      )}

      {panel === 'check' && (
        <form className="wb-sheet" onSubmit={submitCheck}>
          <p>
            <strong>Quick check:</strong> <MathText text={page.check} />
          </p>
          <div className="wb-sheet-row">
            <input
              autoFocus
              aria-label="Your answer"
              placeholder="Your answer..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={asking}
            />
            {answerMic.supported && (
              <button type="button" className={`icon-btn ${answerMic.listening ? 'listening' : ''}`} onClick={answerMic.toggle} aria-label="Answer by voice">
                <MicIcon />
              </button>
            )}
            <button className="primary" disabled={asking || !answer.trim()}>
              {asking ? 'Checking...' : 'Check'}
            </button>
          </div>
          <button type="button" className="link" onClick={skipCheck} disabled={asking}>
            Skip and continue
          </button>
        </form>
      )}

      {panel === 'ask' && (
        <form className="wb-sheet" onSubmit={submitAsk}>
          <p>
            <strong>Ask the teacher</strong> about this board.
          </p>
          <div className="wb-sheet-row">
            <input
              autoFocus
              aria-label="Your question"
              placeholder="e.g. Why does this work?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={asking}
            />
            {askMic.supported && (
              <button type="button" className={`icon-btn ${askMic.listening ? 'listening' : ''}`} onClick={askMic.toggle} aria-label="Ask by voice">
                <MicIcon />
              </button>
            )}
            <button className="primary" disabled={asking || !question.trim()}>
              {asking ? 'Thinking...' : 'Ask'}
            </button>
          </div>
          <button type="button" className="link" onClick={closeAsk} disabled={asking}>
            Never mind
          </button>
        </form>
      )}

      <div className="wb-track" aria-label="Boards">
        {pages.map((p, i) => (
          <button
            key={i}
            className={`seg ${i < index ? 'done' : ''} ${i === index ? 'now' : ''} ${isExtra(p) ? 'extra' : ''}`}
            onClick={() => goTo(i)}
            aria-label={`Board ${i + 1}: ${p.title}`}
            aria-current={i === index ? 'step' : undefined}
          >
            <span style={i === index ? { width: `${(boardDone * 100).toFixed(1)}%` } : undefined} />
          </button>
        ))}
        {generating && <span className="seg pending" title="More boards are on the way" />}
      </div>

      <div className="wb-controls">
        <button className="icon-btn" onClick={prev} aria-label="Previous board">
          <PrevIcon />
        </button>
        <button className="icon-btn play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
        </button>
        <button className="icon-btn" onClick={next} disabled={following < 0 && generating} aria-label="Next board">
          <NextIcon />
        </button>
        <span className="spacer" />
        {speechSupported && (
          <button className={`icon-btn ${speaking ? 'on' : ''}`} onClick={toggleVoice} aria-label={speaking ? 'Mute the teacher' : 'Turn the voice on'} aria-pressed={speaking}>
            <SoundIcon on={speaking} />
          </button>
        )}
        <button className={`icon-btn ${showCaptions ? 'on' : ''}`} onClick={toggleCaptions} aria-label="Captions" aria-pressed={showCaptions} disabled={!speaking}>
          <CaptionsIcon />
        </button>
        <button className={`icon-btn ${panel === 'ask' ? 'on' : ''}`} onClick={() => (panel === 'ask' ? closeAsk() : openAsk())} aria-label="Raise your hand to ask">
          <HandIcon />
        </button>
        <div className="menu-wrap">
          <button className={`icon-btn ${panel === 'menu' ? 'on' : ''}`} onClick={() => setPanel(panel === 'menu' ? null : 'menu')} aria-label="More" aria-expanded={panel === 'menu'}>
            <MoreIcon />
          </button>
          {panel === 'menu' && (
            <div className="menu" role="menu">
              <div className="menu-pace" role="group" aria-label="Speed">
                {PACES.map((p) => (
                  <button
                    key={p.value}
                    className={pace === p.value ? 'on' : ''}
                    onClick={() => {
                      setPace(p.value)
                      savePrefs({ pace: p.value })
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <button role="menuitem" onClick={restartBoard}>
                Replay this board
              </button>
              <button role="menuitem" onClick={() => (setPanel(null), onQuiz())} disabled={generating}>
                {progress.quizScore ? 'Review the quiz' : 'Take the quiz'}
              </button>
              <button role="menuitem" onClick={() => (setPanel(null), downloadNotes(lesson.title, pages))} disabled={generating}>
                Download notes
              </button>
              <button role="menuitem" onClick={() => (setPanel(null), setPlaying(false), setPrinting(true))} disabled={generating}>
                Print / save as PDF
              </button>
              {document.fullscreenEnabled && (
                <button
                  role="menuitem"
                  onClick={() => {
                    setPanel(null)
                    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
                    else document.documentElement.requestFullscreen().catch(() => {})
                  }}
                >
                  {document.fullscreenElement ? 'Exit full screen' : 'Full screen'}
                </button>
              )}
              <button role="menuitem" onClick={() => (setPanel(null), setPlaying(false), onSettings())}>
                Settings
              </button>
              {spent > 0 && <small className="menu-cost">≈ ${spent < 0.01 ? spent.toFixed(3) : spent.toFixed(2)} used so far</small>}
            </div>
          )}
        </div>
      </div>

      {printing && <PrintLesson title={lesson.title} pages={pages} />}
    </div>
  )
}

const PRINT_SIZE: BoardSize = { layout: 'wide', width: 1600, height: 900, scale: 0.42 }

/** Every board finished, with what the teacher said, for printing or saving as PDF. */
function PrintLesson({ title, pages }: { title: string; pages: TopicProgress['pages'] }) {
  return (
    <div className="print-lesson">
      <h1>{title}</h1>
      {pages.map((p, i) => (
        <section key={i} className="print-board">
          <h2>{p.question && !p.verdict ? `Q: ${p.question}` : p.title}</h2>
          <div className="wb-frame" style={{ width: PRINT_SIZE.width * PRINT_SIZE.scale, height: PRINT_SIZE.height * PRINT_SIZE.scale }}>
            <div className="wb-surface">
              <Board page={p} beat={p.beats.length} t={0} size={PRINT_SIZE} pen={false} />
            </div>
          </div>
          <p>
            <MathText text={p.beats.map((b) => b.say).join(' ')} />
          </p>
          {p.check && (
            <p>
              <strong>Quick check:</strong> <MathText text={p.check} />
            </p>
          )}
        </section>
      ))}
    </div>
  )
}
