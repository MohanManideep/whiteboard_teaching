import { useRef, useState } from 'react'
import { materialFromText, readMaterial, type Material } from '../lib/material'

interface Props {
  material: Material | null
  onMaterial: (m: Material | null) => void
  onError: (message: string) => void
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function Upload({ material, onMaterial, onError }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [pasting, setPasting] = useState(false)
  const [text, setText] = useState('')

  const handle = async (file: File | undefined) => {
    if (!file) return
    try {
      onMaterial(await readMaterial(file))
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Could not read that file.')
    }
  }

  if (material) {
    return (
      <div className="file-chip">
        <span className="file-icon">{material.kind === 'pdf' ? 'PDF' : 'TXT'}</span>
        <div>
          <strong>{material.name}</strong>
          <small>{formatSize(material.sizeBytes)}</small>
        </div>
        <button className="link" onClick={() => onMaterial(null)}>
          Change
        </button>
      </div>
    )
  }

  if (pasting) {
    return (
      <div className="paste">
        <textarea
          placeholder="Paste your notes, a chapter, or an article here..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
        />
        <div className="row end">
          <button className="link" onClick={() => setPasting(false)}>
            Upload a file instead
          </button>
          <button className="primary" disabled={!text.trim()} onClick={() => onMaterial(materialFromText(text))}>
            Use this text
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`dropzone ${dragging ? 'dragging' : ''}`}
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        handle(e.dataTransfer.files[0])
      }}
    >
      <input
        ref={input}
        type="file"
        hidden
        accept=".pdf,.txt,.md,.markdown,.tex,.csv,.html,application/pdf,text/*"
        onChange={(e) => handle(e.target.files?.[0])}
      />
      <strong>Drop your study material here</strong>
      <span>or click to choose a PDF or text file</span>
      <button
        className="link"
        onClick={(e) => {
          e.stopPropagation()
          setPasting(true)
        }}
      >
        or paste text
      </button>
    </div>
  )
}
