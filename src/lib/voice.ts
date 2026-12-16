import type { LessonPage } from './library'
import { speakable } from './speech'

/** Gemini's natural text-to-speech voices that suit a teacher. */
export const AI_VOICES = [
  { name: 'Sulafat', label: 'warm' },
  { name: 'Achird', label: 'friendly' },
  { name: 'Charon', label: 'informative' },
  { name: 'Kore', label: 'firm and clear' },
  { name: 'Puck', label: 'upbeat' },
  { name: 'Leda', label: 'youthful' },
] as const
export const DEFAULT_AI_VOICE = 'Sulafat'
/** The natural voice model, then a lighter one with its own free quota for when the first is busy or used up. */
const TTS_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']

/** One board's speech as one audio clip, with where each beat starts in it. */
export interface BoardAudio {
  url: string
  /** Start of each beat in seconds; one more entry for the check question when there is one. */
  starts: number[]
  duration: number
}

/**
 * Why a clip could not be made. `quota` (the day's free clips are used up) and `key` (the key does not work)
 * stop the AI voice for the lesson; `busy` and `other` only affect that board.
 */
export type VoiceProblem = 'quota' | 'key' | 'busy' | 'other'
export class VoiceError extends Error {
  kind: VoiceProblem
  /** The HTTP status, when the API answered. */
  status: number
  constructor(message: string, kind: VoiceProblem, status = 0) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

/** What the teacher says on a board, one line per beat, then the check question. */
export function boardLines(page: LessonPage): string[] {
  const lines = page.beats.map((b) => speakable(b.say ?? '').replace(/\s+/g, ' ').trim())
  if (page.check?.trim() && !page.question && !page.verdict) lines.push(speakable(page.check).replace(/\s+/g, ' ').trim())
  return lines
}

async function decodeBase64(b64: string): Promise<ArrayBuffer> {
  const res = await fetch(`data:application/octet-stream;base64,${b64}`)
  return res.arrayBuffer()
}

/** Little-endian 16-bit mono PCM samples and their rate, from raw PCM or a WAV file. */
function readPcm(bytes: ArrayBuffer, mime: string): { pcm: Int16Array; rate: number } {
  const view = new DataView(bytes)
  if (bytes.byteLength > 44 && view.getUint32(0, false) === 0x52494646 /* RIFF */) {
    let rate = 24000
    let at = 12
    while (at + 8 <= bytes.byteLength) {
      const id = view.getUint32(at, false)
      const size = view.getUint32(at + 4, true)
      if (id === 0x666d7420 /* fmt  */) rate = view.getUint32(at + 12, true)
      if (id === 0x64617461 /* data */) {
        const len = Math.min(size, bytes.byteLength - at - 8) & ~1
        return { pcm: new Int16Array(bytes.slice(at + 8, at + 8 + len)), rate }
      }
      at += 8 + size + (size & 1)
    }
  }
  const rate = Number(/rate=(\d+)/i.exec(mime)?.[1] ?? 24000)
  return { pcm: new Int16Array(bytes.slice(0, bytes.byteLength & ~1)), rate }
}

function wavBlob(pcm: Int16Array, rate: number): Blob {
  const header = new DataView(new ArrayBuffer(44))
  const text = (at: number, s: string) => [...s].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  header.setUint32(4, 36 + pcm.byteLength, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, rate, true)
  header.setUint32(28, rate * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  text(36, 'data')
  header.setUint32(40, pcm.byteLength, true)
  return new Blob([header.buffer, pcm.buffer as ArrayBuffer], { type: 'audio/wav' })
}

/** Sentence ends, where the voice pauses; Chinese, Japanese and Hindi full stops need no space after them. */
const SENTENCE_END = /(?<=[.!?…]["'”’)\]]*)\s+|(?<=[。！？।])/

/**
 * Finds where each line starts in the clip. The voice pauses after every sentence, so the sentence ends are
 * matched to the pauses whose spacing best fits the length of each sentence (a pause may also be missing).
 */
export function alignLines(pcm: Int16Array, rate: number, lines: string[]): number[] {
  const frame = Math.max(1, Math.round(rate * 0.02))
  const n = Math.floor(pcm.length / frame)
  const duration = pcm.length / rate
  if (n < 5) return lines.map(() => 0)
  const rms = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let j = i * frame; j < (i + 1) * frame; j++) {
      const v = pcm[j] / 32768
      s += v * v
    }
    rms[i] = Math.sqrt(s / frame)
  }
  const sorted = Array.from(rms).sort((a, b) => a - b)
  const quiet = sorted[Math.floor(n * 0.1)]
  const loud = sorted[Math.floor(n * 0.9)]
  const threshold = quiet + (loud - quiet) * 0.1
  let first = 0
  while (first < n && rms[first] < threshold) first++
  let last = n - 1
  while (last > first && rms[last] < threshold) last--
  const t = (f: number) => (f * frame) / rate
  const begin = Math.max(0, t(first) - 0.06)
  const end = t(last + 1)

  // Places a sentence may start: the beginning, and the end of every pause of 140 ms or more.
  const at = [begin]
  const pause = [0]
  let run = 0
  for (let i = first; i <= last; i++) {
    if (rms[i] < threshold) run++
    else {
      if (run >= 7) {
        at.push(Math.max(0, t(i) - 0.06))
        pause.push(t(run))
      }
      run = 0
    }
  }

  const units: { line: number; chars: number }[] = []
  lines.forEach((l, i) => {
    for (const s of l.split(SENTENCE_END)) if (s.trim()) units.push({ line: i, chars: s.trim().length })
  })
  const starts = lines.map(() => begin)
  const U = units.length
  if (U === 0) return starts
  // Expected time of a run of sentences: its length in characters (plus a little for the pause after each).
  const reach = [0]
  for (const u of units) reach.push(reach[reach.length - 1] + u.chars + 4)
  const secPerChar = (end - begin) / reach[U]
  // A missing pause between lines costs more than one between sentences of the same line.
  const newLines = [0]
  for (let u = 1; u < U; u++) newLines.push(newLines[u - 1] + (units[u].line !== units[u - 1].line ? 1 : 0))
  const expected = (a: number, b: number) => secPerChar * (reach[b] - reach[a])
  const spanCost = (a: number, b: number, sec: number) => {
    const missed = b - a - 1
    const missedLines = missed > 0 ? newLines[b - 1] - newLines[a] : 0
    return Math.abs(Math.log(sec / expected(a, b))) + 0.8 * missedLines + 0.4 * (missed - missedLines)
  }
  // Runs of sentences far shorter or longer than expected are not considered.
  const plausible = (a: number, b: number, sec: number) => sec > expected(a, b) / 4 && sec < expected(a, b) * 4

  // Dynamic programming: cost[u][j] is the best fit with sentence u starting at place j.
  const P = at.length
  const MAX_MISSED = 3
  const cost = new Float64Array(U * P).fill(Infinity)
  const back = new Int32Array(U * P).fill(-1)
  cost[0] = 0
  for (let b = 1; b < U; b++)
    for (let j = 1; j < P; j++) {
      const longer = 0.3 * Math.min(1, pause[j] / 0.4)
      for (let a = Math.max(0, b - 1 - MAX_MISSED); a < b; a++)
        for (let k = j - 1; k >= 0 && at[j] - at[k] < expected(a, b) * 4; k--) {
          const before = cost[a * P + k]
          if (before === Infinity || !plausible(a, b, at[j] - at[k])) continue
          const c = before + spanCost(a, b, at[j] - at[k]) - longer
          if (c < cost[b * P + j]) {
            cost[b * P + j] = c
            back[b * P + j] = a * P + k
          }
        }
    }
  let best = Infinity
  let state = -1
  for (let a = Math.max(0, U - 1 - MAX_MISSED); a < U; a++)
    for (let k = 0; k < P; k++) {
      const before = cost[a * P + k]
      if (before === Infinity || !plausible(a, U, end - at[k])) continue
      const c = before + spanCost(a, U, end - at[k])
      if (c < best) {
        best = c
        state = a * P + k
      }
    }
  const unitStart = units.map((_, u) => begin + secPerChar * reach[u])
  // Walk back through the chosen pauses; sentences without their own pause are spread by length.
  for (let b = U, endAt = end; state >= 0; state = back[state]) {
    const a = Math.floor(state / P)
    const from = at[state % P]
    for (let u = a; u < b; u++) unitStart[u] = from + ((endAt - from) * (reach[u] - reach[a])) / (reach[b] - reach[a])
    b = a
    endAt = from
  }
  // Each line starts with its first sentence; an empty line starts where the next one does.
  let next = duration
  for (let i = lines.length - 1; i >= 0; i--) {
    const u = units.findIndex((x) => x.line === i)
    if (u >= 0) next = unitStart[u]
    starts[i] = next
  }
  return starts
}

// Clips are kept in IndexedDB too, so watching a lesson again costs nothing.
const DB = 'whiteboard-tutor-audio'
const STORE = 'clips'
const KEEP = 40

interface StoredClip {
  key: string
  wav: Blob
  starts: number[]
  duration: number
  at: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'key' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function loadClip(key: string): Promise<StoredClip | null> {
  try {
    const db = await openDb()
    return await new Promise((resolve) => {
      const req = db.transaction(STORE).objectStore(STORE).get(key)
      req.onsuccess = () => resolve((req.result as StoredClip) ?? null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

async function saveClip(clip: StoredClip): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    store.put(clip)
    const all = store.getAll()
    all.onsuccess = () => {
      const old = (all.result as StoredClip[]).sort((a, b) => b.at - a.at).slice(KEEP)
      for (const c of old) store.delete(c.key)
    }
  } catch {
    // Not saved; it is made again next time.
  }
}

async function hash(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Voice models that were busy, used up or missing, and until when to try the other one first. */
const resting = new Map<string, number>()

async function requestClip(apiKey: string, voice: string, lines: string[]): Promise<{ pcm: Int16Array; rate: number }> {
  const now = Date.now()
  const order = [...TTS_MODELS.filter((m) => (resting.get(m) ?? 0) <= now), ...TTS_MODELS.filter((m) => (resting.get(m) ?? 0) > now)]
  const problems: VoiceProblem[] = []
  for (const model of order) {
    try {
      return await requestClipFrom(apiKey, voice, lines, model)
    } catch (e) {
      if (!(e instanceof VoiceError) || e.kind === 'key') throw e
      // A model this key cannot use counts like one with no clips left today.
      const kind = e.status === 404 ? 'quota' : e.kind
      problems.push(kind)
      resting.set(model, Date.now() + (kind === 'quota' ? 6 * 3600_000 : kind === 'busy' ? 3 * 60_000 : 0))
    }
  }
  const kind = problems.every((k) => k === 'quota') ? 'quota' : problems.includes('busy') ? 'busy' : 'other'
  throw new VoiceError(kind === 'quota' ? 'The AI voice has reached its limit for today.' : 'The AI voice could not be made.', kind)
}

async function requestClipFrom(apiKey: string, voice: string, lines: string[], model: string): Promise<{ pcm: Int16Array; rate: number }> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 60_000)
  try {
    let res: Response
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: lines.filter(Boolean).join('\n') }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
          },
        }),
        signal: ctrl.signal,
      })
    } catch {
      throw new VoiceError('The AI voice could not be reached.', 'busy')
    }
    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[]
      }
      const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
      if (!part?.inlineData?.data) throw new VoiceError('The AI voice returned no audio.', 'other')
      const bytes = await decodeBase64(part.inlineData.data)
      return readPcm(bytes, part.inlineData.mimeType ?? '')
    }
    const detail = await res.text().catch(() => '')
    // A per-minute limit passes quickly; any other limit (the daily one) lasts until tomorrow.
    if (res.status === 429) throw new VoiceError('The AI voice has reached its limit for now.', /PerMinute/i.test(detail) ? 'busy' : 'quota', 429)
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /api.?key/i.test(detail)))
      throw new VoiceError('The Gemini key for the voice did not work.', 'key', res.status)
    throw new VoiceError(`The AI voice could not be made (${res.status}).`, res.status >= 500 ? 'busy' : 'other', res.status)
  } finally {
    clearTimeout(timer)
  }
}

const clips = new Map<string, Promise<BoardAudio>>()

/** The board's speech in the chosen Gemini voice: from memory, from this device, or made once by the API. */
export function boardAudio(apiKey: string, voice: string, page: LessonPage): Promise<BoardAudio> {
  const lines = boardLines(page)
  const id = `${TTS_MODELS[0]}|${voice}|${lines.join('\n')}`
  let clip = clips.get(id)
  if (!clip) {
    clip = (async () => {
      const key = await hash(id)
      const saved = await loadClip(key)
      if (saved) return { url: URL.createObjectURL(saved.wav), starts: saved.starts, duration: saved.duration }
      const { pcm, rate } = await requestClip(apiKey, voice, lines)
      const starts = alignLines(pcm, rate, lines)
      const duration = pcm.length / rate
      const wav = wavBlob(pcm, rate)
      saveClip({ key, wav, starts, duration, at: Date.now() })
      return { url: URL.createObjectURL(wav), starts, duration }
    })()
    clips.set(id, clip)
    // A failed clip can be tried again later.
    clip.catch(() => clips.delete(id))
  }
  return clip
}

let silence = ''
/** A moment of silence, played inside a tap so later clips may play on phones. */
export function silenceUrl(): string {
  if (!silence) silence = URL.createObjectURL(wavBlob(new Int16Array(2400), 24000))
  return silence
}
