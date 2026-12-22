import { useEffect, useState } from 'react'

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Turns LaTeX-ish text into something a voice can read. */
export function speakable(text: string): string {
  return text
    .replace(/_{2,}/g, ' blank ')
    .replace(/\s*(?:→|\\to\b|\\rightarrow)\s*/g, ' leads to ')
    .replace(/\\cdot|\\times|×/g, ' times ')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2')
    .replace(/\^2\b/g, ' squared')
    .replace(/\^\{?([^}\s]+)\}?/g, ' to the power $1')
    .replace(/\\(sqrt)/g, 'square root of ')
    .replace(/\\[a-zA-Z]+/g, (m) => m.slice(1))
    .replace(/[{}_*#`]/g, ' ')
    .replace(/\s+/g, ' ')
}

const NATURAL = /natural|neural|online|network|premium|enhanced|wavenet|journey|studio|siri|eloquence/i
const POOR = /compact|espeak|robot|novelty|whisper|zarvox|trinoids|bells|boing|bubbles|cellos|bad news|good news|jester|organ|superstar/i

const norm = (lang: string) => lang.toLowerCase().replace('_', '-')

/**
 * Picks the most natural-sounding voice for the lesson's language.
 * Network and "natural" voices sound far less robotic than the basic offline ones.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string, preferred?: string): SpeechSynthesisVoice | undefined {
  const base = norm(lang || 'en').split('-')[0]
  const fits = (v: SpeechSynthesisVoice) => norm(v.lang).split('-')[0] === base
  const chosen = preferred ? voices.find((v) => v.name === preferred) : undefined
  if (chosen && fits(chosen)) return chosen
  const pool = voices.filter(fits)
  if (!pool.length) return undefined
  const local = norm(typeof navigator !== 'undefined' ? navigator.language : 'en-US')
  let best: SpeechSynthesisVoice | undefined
  let bestScore = -Infinity
  for (const v of pool) {
    let score = 0
    if (NATURAL.test(v.name)) score += 6
    if (/google/i.test(v.name)) score += 3
    if (!v.localService) score += 2
    if (norm(v.lang) === local) score += 1
    if (base === 'en' && /en-(us|gb)/.test(norm(v.lang))) score += 1
    if (POOR.test(v.name)) score -= 8
    if (score > bestScore) {
      best = v
      bestScore = score
    }
  }
  return best
}

export type SpeechEnd = 'ended' | 'stopped' | 'failed'

export interface Speech {
  /** Resolves when the sentence has been spoken, was stopped, or could not be spoken. */
  done: Promise<SpeechEnd>
  stop: () => void
}

/** Errors that only mean we interrupted the voice ourselves. */
const QUIET_ERRORS = new Set(['interrupted', 'canceled'])

/** Says one short beat with the device's built-in voice. */
export function speakDevice(text: string, rate: number, voice: SpeechSynthesisVoice | undefined, lang: string): Speech {
  if (!speechSupported || !text.trim()) return { done: Promise.resolve('ended'), stop: () => {} }
  const synth = window.speechSynthesis
  let finish: (how: SpeechEnd) => void = () => {}
  let over = false
  const done = new Promise<SpeechEnd>((resolve) => (finish = resolve))
  const utterance = new SpeechSynthesisUtterance(speakable(text))
  utterance.rate = rate
  utterance.lang = voice?.lang ?? lang
  if (voice) utterance.voice = voice
  // Some browsers never fire "end"; don't wait forever.
  const words = text.split(/\s+/).length
  const fallback = setTimeout(() => finish('ended'), (words / (2.3 * rate)) * 1000 * 1.8 + 2500)
  utterance.onend = () => {
    over = true
    clearTimeout(fallback)
    finish('ended')
  }
  utterance.onerror = (e) => {
    over = true
    clearTimeout(fallback)
    finish(QUIET_ERRORS.has(e.error) ? 'stopped' : 'failed')
  }
  const busy = synth.speaking || synth.pending
  synth.cancel()
  // Chrome can drop an utterance queued in the same tick as cancel(), and can get stuck paused.
  const start = setTimeout(() => {
    synth.resume()
    synth.speak(utterance)
  }, busy ? 80 : 0)
  return {
    done,
    stop: () => {
      clearTimeout(start)
      clearTimeout(fallback)
      utterance.onend = null
      utterance.onerror = null
      // Only silence the voice if this sentence is still being said; something else may be speaking now.
      if (!over) synth.cancel()
      over = true
      finish('stopped')
    },
  }
}

/** Must run inside a tap: lets mobile browsers speak later without another tap. */
export function unlockSpeech(): void {
  if (!speechSupported) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  window.speechSynthesis.speak(u)
}

export function stopSpeaking(): void {
  if (speechSupported) window.speechSynthesis.cancel()
}

/** The voices the browser offers (they load asynchronously in some browsers). */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (speechSupported ? window.speechSynthesis.getVoices() : []))
  useEffect(() => {
    if (!speechSupported) return
    const update = () => setVoices(window.speechSynthesis.getVoices())
    update()
    window.speechSynthesis.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])
  return voices
}
