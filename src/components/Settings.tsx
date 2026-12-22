import { useState } from 'react'
import { provider, PROVIDERS, type ProviderId } from '../lib/providers'
import { speechSupported, useVoices } from '../lib/speech'
import type { Teacher } from '../lib/storage'
import { AI_VOICES } from '../lib/voice'

export const LEVELS = ['complete beginner', 'high school student', 'university student', 'professional'] as const

const TEACHERS: { id: Teacher; name: string; about: string }[] = [
  { id: 'builtin', name: 'Built-in teacher', about: 'Free, no key. Short lessons from your files, Wikipedia and ready-made ones.' },
  { id: 'ai', name: 'AI teacher', about: 'Detailed lessons, each written once with your own key and then kept. Replays, checks and quizzes use no AI.' },
]

export interface SettingsValue {
  teacher: Teacher
  provider: ProviderId
  apiKey: string
  remember: boolean
  model: string
  customModel?: boolean
  level: string
  voiceName?: string
  /** Gemini voice name, or '' / undefined for the device voice. */
  aiVoice?: string
  /** Gemini key used for the voice. */
  voiceKey?: string
}

interface Props extends SettingsValue {
  onChange: (next: Partial<SettingsValue>) => void
  showVoice?: boolean
}

export function Settings({ teacher, provider: providerId, apiKey, remember, model, level, voiceName, aiVoice, voiceKey, onChange, showVoice }: Props) {
  const info = provider(providerId)
  const known = info.models.some((m) => m.id === model)
  const [custom, setCustom] = useState(!known)
  const [check, setCheck] = useState<{ ok: boolean; text: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const voices = useVoices()

  const test = async () => {
    setTesting(true)
    setCheck(null)
    try {
      const { friendlyError, testKey } = await import('../lib/ai')
      await testKey(providerId, apiKey, model).then(
        () => setCheck({ ok: true, text: 'Key works.' }),
        (e) => setCheck({ ok: false, text: friendlyError(e) }),
      )
    } catch {
      setCheck({ ok: false, text: 'Could not check the key. Are you online?' })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="settings">
      <div className="teachers" role="radiogroup" aria-label="Teacher">
        {TEACHERS.map((t) => (
          <label key={t.id} className={`teacher ${teacher === t.id ? 'on' : ''}`}>
            <input type="radio" name={`teacher-${showVoice ? 'settings' : 'home'}`} checked={teacher === t.id} onChange={() => onChange({ teacher: t.id })} />
            <span>
              <strong>{t.name}</strong>
              <small>{t.about}</small>
            </span>
          </label>
        ))}
      </div>
      {teacher === 'ai' && (
        <>
      <label className="field">
        <span>AI provider</span>
        <select
          value={providerId}
          onChange={(e) => {
            setCheck(null)
            setCustom(false)
            onChange({ provider: e.target.value as ProviderId })
          }}
        >
          {PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>{info.keyLabel}</span>
        <div className="row tight">
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={info.keyPlaceholder}
            value={apiKey}
            onChange={(e) => {
              setCheck(null)
              onChange({ apiKey: e.target.value.trim() })
            }}
          />
          <button type="button" onClick={test} disabled={!apiKey || testing}>
            {testing ? 'Testing...' : 'Test key'}
          </button>
        </div>
        {check && (
          <small className={check.ok ? 'ok' : 'bad'} role="status">
            {check.ok ? '✓ ' : '✗ '}
            {check.text}
          </small>
        )}
        <small>
          Stays in this browser and is sent only to {info.name.replace(/ \(.*\)/, '')}. Get one at{' '}
          <a href={info.keyUrl} target="_blank" rel="noreferrer">
            {info.keyHost}
          </a>
          .
        </small>
      </label>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => onChange({ remember: e.target.checked })} />
        Remember the key on this device
      </label>
        <label className="field">
          <span>AI model</span>
          <select
            value={custom ? '__custom' : model}
            onChange={(e) => {
              setCheck(null)
              if (e.target.value === '__custom') setCustom(true)
              else {
                setCustom(false)
                onChange({ model: e.target.value, customModel: false })
              }
            }}
          >
            {info.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
            <option value="__custom">Other model ID...</option>
          </select>
          {custom && (
            <input
              aria-label="Model ID"
              placeholder="exact model ID"
              value={known ? '' : model}
              onChange={(e) => onChange({ model: e.target.value.trim(), customModel: true })}
            />
          )}
        </label>
        </>
      )}
        <label className="field">
          <span>Teach me as a</span>
          <select value={level} onChange={(e) => onChange({ level: e.target.value })}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
      {showVoice && (
        <label className="field">
          <span>Teacher's voice</span>
          <select
            value={aiVoice ? `ai:${aiVoice}` : `dev:${voiceName ?? ''}`}
            onChange={(e) => {
              const v = e.target.value
              if (v.startsWith('ai:')) onChange({ aiVoice: v.slice(3) })
              else onChange({ aiVoice: '', voiceName: v.slice(4) || undefined })
            }}
          >
            <optgroup label="Natural AI voice (Google Gemini)">
              {AI_VOICES.map((v) => (
                <option key={v.name} value={`ai:${v.name}`}>
                  {v.name}, {v.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="This device's voice">
              <option value="dev:">
                {speechSupported ? "Automatic (most natural voice for the lesson's language)" : 'None (this browser cannot speak; the words appear under the board)'}
              </option>
              {voices.map((v) => (
                <option key={v.name} value={`dev:${v.name}`}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </optgroup>
          </select>
          {aiVoice && (providerId !== 'gemini' || teacher === 'builtin') && (
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              aria-label="Gemini key for the voice"
              placeholder="Your Google Gemini key (AIza...)"
              value={voiceKey ?? ''}
              onChange={(e) => onChange({ voiceKey: e.target.value.trim() })}
            />
          )}
          {aiVoice && (
            <small>
              Spoken by Google Gemini with {providerId === 'gemini' ? 'your Gemini key' : 'this Gemini key'}, one clip per board. Free keys allow only a
              limited number of clips a day; after that the device voice takes over.
            </small>
          )}
        </label>
      )}
    </div>
  )
}
