import { useRef, useState } from 'react'
import { ACCEPT, linkSource, MANY_PAGES, MAX_PAGES, parseRange, readFile, textSource, topicSource, type Source } from '../lib/material'

interface Props {
  sources: Source[]
  /** An AI teacher is chosen. */
  ai: boolean
  busy: boolean
  onChange: (sources: Source[]) => void
  onStart: (sources: Source[]) => void
  onError: (message: string) => void
}

type Tab = 'topic' | 'file' | 'link' | 'paste'

const TABS: { id: Tab; label: string }[] = [
  { id: 'topic', label: 'A topic' },
  { id: 'file', label: 'Files' },
  { id: 'link', label: 'Links' },
  { id: 'paste', label: 'Paste' },
]

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const ICON: Record<Source['kind'], string> = { pdf: 'PDF', text: 'TXT', link: 'WEB', topic: 'TOPIC' }

const TOPIC_IDEAS = ['Black holes', 'Solve x^2 - 5x + 6 = 0', '2x + y = 7, x - y = 2', 'Derivative of x^2 sin(x)', 'Tectonic plates', 'World War I']

export function Upload({ sources, ai, busy, onChange, onStart, onError }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [tab, setTab] = useState<Tab>('topic')
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  /** Each tab keeps what was typed in it. */
  const [typed, setTyped] = useState<Partial<Record<Tab, string>>>({})
  const value = typed[tab] ?? ''
  const setValue = (v: string) => setTyped((all) => ({ ...all, [tab]: v }))

  const add = (more: Source[]) => onChange([...sources, ...more])

  const addFiles = async (files: FileList | null | undefined) => {
    if (!files?.length) return
    setReading(true)
    const added: Source[] = []
    for (const file of Array.from(files)) {
      try {
        added.push(await readFile(file))
      } catch (e) {
        onError(e instanceof Error ? e.message : `Could not read ${file.name}.`)
      }
    }
    setReading(false)
    if (added.length) add(added)
  }

  const submit = () => {
    const v = value.trim()
    if (!v || busy) return
    try {
      const more = tab === 'topic' ? [topicSource(v)] : tab === 'paste' ? [textSource(v)] : v.split(/\s+/).filter(Boolean).map(linkSource)
      // With nothing else added yet, one step is enough.
      if (sources.length) {
        add(more)
        setValue('')
      } else onStart(more)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'That did not work.')
    }
  }

  return (
    <div className="sources">
      {sources.length > 0 && (
        <ul className="source-list">
          {sources.map((s, i) => (
            <li key={i} className="file-chip">
              <span className="file-icon">{ICON[s.kind]}</span>
              <div>
                <strong>{s.name}</strong>
                <small>
                  {s.kind === 'link'
                    ? 'Read when you start'
                    : s.kind === 'topic'
                      ? ai
                        ? 'Taught from the AI’s own knowledge'
                        : 'Looked up on Wikipedia'
                      : `${formatSize(s.sizeBytes)}${s.kind === 'pdf' && s.pages ? ` · ${s.pages} pages` : ''}`}
                </small>
                {s.kind === 'pdf' && s.pages && s.pages > 1 && (
                  <PageRange
                    pages={s.pages}
                    value={s.range ?? ''}
                    onChange={(range) => onChange(sources.map((x, j) => (j === i ? { ...s, range } : x)))}
                  />
                )}
              </div>
              <button className="link" onClick={() => onChange(sources.filter((_, j) => j !== i))} aria-label={`Remove ${s.name}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'file' && (
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          role="button"
          tabIndex={0}
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            addFiles(e.dataTransfer.files)
          }}
        >
          <input ref={input} type="file" hidden multiple accept={ACCEPT} onChange={(e) => addFiles(e.target.files)} />
          <strong>{reading ? 'Reading...' : 'Drop files here, or click to choose'}</strong>
          <span>PDF, PowerPoint slides (.pptx), Word (.docx) or text. You can add several.</span>
        </div>
      )}

      {tab === 'paste' && (
        <div className="paste">
          <textarea
            placeholder="Paste your notes, a chapter, or an article here..."
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={7}
          />
          <div className="row end">
            <button className="primary" disabled={!value.trim() || busy} onClick={submit}>
              {sources.length ? 'Add this text' : 'Teach me this'}
            </button>
          </div>
        </div>
      )}

      {(tab === 'topic' || tab === 'link') && (
        <form
          className="ask"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <input
            aria-label={tab === 'topic' ? 'Topic to learn' : 'Web link'}
            placeholder={tab === 'topic' ? 'e.g. Volcanoes, or 2x + 3 = 7' : 'https://... (paste one or more links)'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button className="primary" disabled={!value.trim() || busy}>
            {sources.length ? 'Add' : 'Teach me'}
          </button>
        </form>
      )}

      {tab === 'topic' && sources.length === 0 && (
        <div className="ideas">
          {TOPIC_IDEAS.map((t) => (
            <button key={t} className="chip" disabled={busy} onClick={() => onStart([topicSource(t)])}>
              {t}
            </button>
          ))}
        </div>
      )}
      {tab === 'link' && <p className="hint">{ai
            ? 'Articles, docs and Wikipedia pages work best. Pages behind a login can’t be read.'
            : 'Wikipedia pages always work. Many other sites block apps from reading them; save those as a PDF and upload it.'}</p>}
    </div>
  )
}

function PageRange({ pages, value, onChange }: { pages: number; value: string; onChange: (v: string) => void }) {
  let problem = ''
  let count = pages
  if (value.trim()) {
    try {
      count = parseRange(value, pages).length
    } catch (e) {
      problem = e instanceof Error ? e.message : 'Invalid range'
    }
  }
  return (
    <label className="page-range">
      <span>Pages to use</span>
      <input placeholder={`all (1-${pages})`} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!problem} />
      {problem ? (
        <em className="bad">{problem}</em>
      ) : count > MAX_PAGES ? (
        <em className="bad">{count} pages is more than the AI can read at once ({MAX_PAGES}). Pick a chapter, e.g. 1-40.</em>
      ) : count > MANY_PAGES ? (
        <em className="warn-text">{count} pages: this works, but each lesson costs more. A chapter at a time is cheaper.</em>
      ) : value.trim() ? (
        <em>{count} pages</em>
      ) : null}
    </label>
  )
}
