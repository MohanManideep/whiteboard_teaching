/** Read text aloud with the browser's built-in voices. */
export function speak(text: string, rate = 1): void {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const plain = text.replace(/\$([^$]+)\$/g, '$1')
  const utterance = new SpeechSynthesisUtterance(plain)
  utterance.rate = rate
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
