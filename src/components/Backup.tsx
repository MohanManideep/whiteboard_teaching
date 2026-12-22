import { useRef } from 'react'

interface Props {
  /** There are courses to save. */
  any: boolean
  busy: boolean
  onSave: () => void
  onRestore: (file: File) => void
}

/** Courses live only in this browser, so they can be saved to a file and brought back. */
export function Backup({ any, busy, onSave, onRestore }: Props) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="card backup">
      <h2>Keep your lessons safe</h2>
      <p className="hint">Your courses are stored only in this browser. Save them to a file, or bring them over from another device. Your AI key is never in the file.</p>
      <div className="row">
        <button disabled={!any || busy} onClick={onSave}>
          Save a backup
        </button>
        <button disabled={busy} onClick={() => input.current?.click()}>
          Restore a backup
        </button>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept=".json,application/json"
        aria-label="Backup file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onRestore(file)
        }}
      />
    </div>
  )
}
