/** Turns a web page (or a Wikipedia article) into simple Markdown: headings, paragraphs, lists and formulas. */

const SKIP =
  'script,style,noscript,template,nav,footer,aside,form,button,figure,table,iframe,svg,.navbox,.infobox,.reflist,.reference,.mw-editsection,.hatnote,.thumb,.toc,#toc,.sidebar,.metadata,.noprint,.mw-empty-elt,.shortdescription,.gallery,.ambox,.IPA,.ext-phonos,sup.reference'

function texOf(el: Element): string {
  const raw = el.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? el.querySelector('img[alt]')?.getAttribute('alt') ?? ''
  return raw
    .trim()
    .replace(/^\{\\(?:displaystyle|textstyle)\s*([\s\S]*)\}$/, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function inline(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? ''
  if (node.nodeType !== 1) return ''
  const el = node as Element
  if (el.matches(SKIP)) return ''
  if (el.matches('.mwe-math-element, math')) {
    const tex = texOf(el)
    return tex ? ` $${tex}$ ` : ''
  }
  if (el.localName === 'br') return ' '
  return Array.from(el.childNodes).map(inline).join('')
}

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()

export function htmlToMarkdown(root: Element): string {
  const out: string[] = []
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (child.matches(SKIP)) continue
      const tag = child.localName
      const heading = /^h([1-6])$/.exec(tag)
      if (heading) {
        const t = tidy(inline(child))
        if (t) out.push(`${'#'.repeat(Number(heading[1]))} ${t}`)
      } else if (tag === 'p' || tag === 'blockquote') {
        const t = tidy(inline(child))
        const only = /^\$([^$]+)\$[.,]?$/.exec(t)
        if (only) out.push(`$$${only[1]}$$`)
        else if (t) out.push(t)
      } else if (tag === 'ul' || tag === 'ol') {
        const items = Array.from(child.children)
          .filter((li) => li.localName === 'li')
          .map((li) => tidy(inline(li)))
          .filter(Boolean)
        if (items.length) out.push(items.map((x, i) => (tag === 'ol' ? `${i + 1}. ${x}` : `- ${x}`)).join('\n'))
      } else if (tag === 'dl') {
        // Wikipedia indents its display formulas with definition lists.
        for (const d of Array.from(child.children)) {
          const t = tidy(inline(d))
          const only = /^\$([^$]+)\$[.,]?$/.exec(t)
          if (only) out.push(`$$${only[1]}$$`)
          else if (t) out.push(t)
        }
      } else walk(child)
    }
  }
  walk(root)
  return out.join('\n\n')
}

/** The main text of a full HTML document. */
export function pageToMarkdown(html: string): { title: string; text: string } {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const root = doc.querySelector('article') ?? doc.querySelector('main, [role="main"]') ?? doc.body
  const title = tidy(doc.querySelector('h1')?.textContent ?? doc.title ?? '')
  let text = root ? htmlToMarkdown(root) : ''
  if (text.length < 200 && doc.body && root !== doc.body) text = htmlToMarkdown(doc.body)
  return { title, text }
}
