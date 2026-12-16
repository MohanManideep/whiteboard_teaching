import { useMemo } from 'react'
import { renderLatex, split } from '../lib/math'

/** Text with inline $math$. */
export function MathText({ text }: { text: string }) {
  const segments = useMemo(() => split(text), [text])
  return (
    <>
      {segments.map((seg, i) =>
        seg.math ? (
          <span key={i} className="inline-math" dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, false) }} />
        ) : (
          <span key={i}>{seg.value}</span>
        ),
      )}
    </>
  )
}
