import { MODELS, type ModelId } from '../lib/ai'

export const LEVELS = ['complete beginner', 'high school student', 'university student', 'professional'] as const

interface Props {
  apiKey: string
  remember: boolean
  model: ModelId
  level: string
  onChange: (next: { apiKey?: string; remember?: boolean; model?: ModelId; level?: string }) => void
}

export function Settings({ apiKey, remember, model, level, onChange }: Props) {
  return (
    <div className="settings">
      <label className="field">
        <span>Anthropic API key</span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="sk-ant-..."
          value={apiKey}
          onChange={(e) => onChange({ apiKey: e.target.value.trim() })}
        />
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
    </div>
  )
}
