import type { ModelId } from './ai'

const KEY = 'wbt.apiKey'
const MODEL = 'wbt.model'

/** Remembered keys live in localStorage; otherwise only in sessionStorage (cleared when the tab closes). */
export function loadKey(): { key: string; remember: boolean } {
  const saved = localStorage.getItem(KEY)
  if (saved) return { key: saved, remember: true }
  return { key: sessionStorage.getItem(KEY) ?? '', remember: false }
}

export function saveKey(key: string, remember: boolean): void {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
  if (!key) return
  if (remember) localStorage.setItem(KEY, key)
  else sessionStorage.setItem(KEY, key)
}

export function loadModel(): ModelId | null {
  return localStorage.getItem(MODEL) as ModelId | null
}

export function saveModel(model: ModelId): void {
  localStorage.setItem(MODEL, model)
}

const PREFS = 'wbt.prefs'

export interface Prefs {
  level?: string
  speed?: number
  voice?: boolean
  voiceName?: string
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
