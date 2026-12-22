import type { LessonPage } from './library'

/** What was written or drawn in one beat, as Markdown. */
function written(page: LessonPage): string[] {
  const out: string[] = []
  for (const b of page.beats) {
    const a = b.action
    if (!a) continue
    switch (a.type) {
      case 'write':
        if (a.text.trim()) out.push(/^\s*[-*•]\s+/.test(a.text) ? `- ${a.text.replace(/^\s*[-*•]\s+/, '')}` : a.text)
        break
      case 'formula':
        if (a.text.trim()) out.push(`$$${a.text.trim().replace(/^\$+|\$+$/g, '')}$$`)
        break
      case 'sketch':
        if (a.text.trim()) out.push(`*Sketch: ${a.text.trim()}*`)
        break
      case 'plot':
        out.push(`*Graph of ${a.exprs.map((e) => `y = ${e}`).join(', ')}${a.text.trim() ? ` (${a.text.trim()})` : ''}*`)
        break
    }
  }
  return out
}

export function lessonToMarkdown(title: string, pages: LessonPage[]): string {
  const parts = [`# ${title}`]
  for (const p of pages) {
    parts.push(`## ${p.question && !p.verdict ? `Q: ${p.question}` : p.title}`)
    const board = written(p)
    if (board.length) parts.push(board.join('\n\n'))
    parts.push(`> ${p.beats.map((b) => b.say.trim()).filter(Boolean).join(' ')}`)
    if (p.check?.trim()) {
      parts.push(`**Quick check:** ${p.check}`)
      if (p.options?.length) parts.push(p.options.map((o, i) => `- ${o}${i === p.answer ? ' ✓' : ''}`).join('\n'))
    }
  }
  return parts.join('\n\n') + '\n'
}

export function downloadNotes(title: string, pages: LessonPage[]): void {
  const blob = new Blob([lessonToMarkdown(title, pages)], { type: 'text/markdown' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${title.replace(/[^\w\- ]+/g, '').trim() || 'lesson'}.md`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
