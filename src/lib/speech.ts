import { useEffect, useState } from 'react'

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Turns LaTeX-ish text into something a voice can read. */
function speakable(text: string): string {
  return text
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1 over $2')
    .replace(/\^2\b/g, ' squared')
    .replace(/\^\{?([^}\s]+)\}?/g, ' to the power $1')
    .replace(/\\(sqrt)/g, 'square root of ')
    .replace(/\\[a-zA-Z]+/g, (m) => m.slice(1))
    .replace(/[{}_]/g, ' ')
}

/** Read text aloud with the browser's built-in voices. `onEnd` fires when it finishes. */
export function speak(text: string, rate = 1, voiceName?: string, onEnd?: () => void): void {
  if (!speechSupported) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(speakable(text))
  utterance.rate = rate
  const voice = window.speechSynthesis.getVoices().find((v) => v.name === voiceName)
  if (voice) utterance.voice = voice
  if (onEnd) utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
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
    window.speechSynthesis.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])
  return voices
}
