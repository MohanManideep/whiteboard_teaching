import { useState } from 'react'
import { friendlyError, MODELS, testKey, type ModelId } from '../lib/ai'
import { speechSupported, useVoices } from '../lib/speech'

export const LEVELS = ['complete beginner', 'high school student', 'university student', 'professional'] as const

export interface SettingsValue {
  apiKey: string
  remember: boolean
  model: ModelId
  level: string
  voiceName?: string
}

interface Props extends SettingsValue {
  onChange: (next: Partial<SettingsValue>) => void
  showVoice?: boolean
}

export function Settings({ apiKey, remember, model, level, voiceName, onChange, showVoice }: Props) {
  const [check, setCheck] = useState<{ ok: boolean; text: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const voices = useVoices()

  const test = async () => {
    setTesting(true)
    setCheck(null)
    try {
      await testKey(apiKey, model)
      setCheck({ ok: true, text: 'Key works.' })
    } catch (e) {
      setCheck({ ok: false, text: friendlyError(e) })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="settings">
      <label className="field">
        <span>Anthropic API key</span>
        <div className="row tight">
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="sk-ant-..."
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
          Stays in this browser and is sent only to Anthropic. Get one at{' '}
          <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer">
            console.anthropic.com
          </a>
          .
        </small>
      </label>
      <label className="check">
        <input type="checkbox" checked={remember} onChange={(e) => onChange({ remember: e.target.checked })} />
        Remember the key on this device
      </label>
      <div className="row">
        <label className="field">
          <span>AI model</span>
          <select value={model} onChange={(e) => onChange({ model: e.target.value as ModelId })}>
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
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
      </div>
      {showVoice && speechSupported && voices.length > 0 && (
        <label className="field">
          <span>Read-aloud voice</span>
          <select value={voiceName ?? ''} onChange={(e) => onChange({ voiceName: e.target.value || undefined })}>
            <option value="">Browser default</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
