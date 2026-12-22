import { provider, type ProviderId } from './providers'

const keyName = (p: ProviderId) => (p === 'anthropic' ? 'wbt.apiKey' : `wbt.apiKey.${p}`)
const modelName = (p: ProviderId) => (p === 'anthropic' ? 'wbt.model' : `wbt.model.${p}`)

/** Remembered keys live in localStorage; otherwise only in sessionStorage (cleared when the tab closes). */
export function loadKey(p: ProviderId): { key: string; remember: boolean } {
  const saved = localStorage.getItem(keyName(p))
  if (saved) return { key: saved, remember: true }
  return { key: sessionStorage.getItem(keyName(p)) ?? '', remember: false }
}

export function saveKey(p: ProviderId, key: string, remember: boolean): void {
  localStorage.removeItem(keyName(p))
  sessionStorage.removeItem(keyName(p))
  if (!key) return
  if (remember) localStorage.setItem(keyName(p), key)
  else sessionStorage.setItem(keyName(p), key)
}

/** The saved model, or the provider's recommended one. Old saved models that no longer exist are replaced. */
export function loadModel(p: ProviderId): string {
  const saved = localStorage.getItem(modelName(p))
  const info = provider(p)
  if (saved && (info.models.some((m) => m.id === saved) || localStorage.getItem(`${modelName(p)}.custom`))) return saved
  return info.models[0].id
}

export function saveModel(p: ProviderId, model: string, custom = false): void {
  localStorage.setItem(modelName(p), model)
  if (custom) localStorage.setItem(`${modelName(p)}.custom`, '1')
  else localStorage.removeItem(`${modelName(p)}.custom`)
}

export function loadProvider(): ProviderId {
  const p = localStorage.getItem('wbt.provider')
  return p === 'openai' || p === 'gemini' ? p : 'anthropic'
}

export function saveProvider(p: ProviderId): void {
  localStorage.setItem('wbt.provider', p)
}

const PREFS = 'wbt.prefs'

export type Teacher = 'builtin' | 'ai'

export interface Prefs {
  /** Who writes new lessons. The built-in teacher needs no key. */
  teacher?: Teacher
  level?: string
  speed?: number
  voice?: boolean
  voiceName?: string
  /** Classroom board: the teacher speaks (default on). */
  voiceOn?: boolean
  /** Classroom board: show what the teacher says under the board. */
  captions?: boolean
  /** Classroom board: 0.85 slow, 1 normal, 1.2 fast. */
  pace?: number
  /** Gemini voice for the teacher; '' means the device voice. Unset: Gemini voice when a Gemini key is saved. */
  aiVoice?: string
}

export function loadPrefs(): Prefs {
  try {
    return JSON.parse(localStorage.getItem(PREFS) ?? '{}') as Prefs
  } catch {
    return {}
  }
}

export function savePrefs(update: Prefs): void {
  localStorage.setItem(PREFS, JSON.stringify({ ...loadPrefs(), ...update }))
}
