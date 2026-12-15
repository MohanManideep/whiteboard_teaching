import type { LessonStep } from './library'
import type { BoardItem } from './schema'

function boardToMarkdown(item: BoardItem): string {
  switch (item.kind) {
    case 'heading':
      return `### ${item.text}`
    case 'formula':
      return `$$${item.text.replace(/^\$+|\$+$/g, '')}$$`
    case 'bullets':
      return [item.text, ...item.items.map((i) => `- ${i}`)].filter(Boolean).join('\n')
    case 'flow':
      return [item.text, item.items.join(' → ')].filter(Boolean).join('\n')
    case 'compare': {
      const rows = item.items.map((r) => `| ${r.split('|').map((c) => c.trim()).join(' | ')} |`)
      const cols = item.items[0]?.split('|').length ?? 2
      const divider = `|${' --- |'.repeat(cols)}`
      return [item.text, rows[0], divider, ...rows.slice(1)].filter(Boolean).join('\n')
    }
    case 'note':
      return `> ${item.text}`
    default:
      return [item.text, ...item.items].filter(Boolean).join('\n')
  }
}

export function lessonToMarkdown(title: string, steps: LessonStep[]): string {
  const parts = [`# ${title}`]
  for (const s of steps) {
    parts.push(`## ${s.question && !s.verdict ? `Q: ${s.question}` : s.title}`)
    parts.push(...s.board.map(boardToMarkdown))
    parts.push(`*${s.narration}*`)
    if (s.check) parts.push(`**Quick check:** ${s.check}`)
  }
  return parts.join('\n\n') + '\n'
}

export function downloadNotes(title: string, steps: LessonStep[]): void {
  const blob = new Blob([lessonToMarkdown(title, steps)], { type: 'text/markdown' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${title.replace(/[^\w\- ]+/g, '').trim() || 'lesson'}.md`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
