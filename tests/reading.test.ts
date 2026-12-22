import JSZip from 'jszip'
import { afterEach, expect, test, vi } from 'vitest'
import { applyPageRanges, parseRange, readFile } from '../src/lib/material'
import { speakable } from '../src/lib/speech'
import { pageToMarkdown } from '../src/lib/teacher/html'
import { toLines, linesToMarkdown } from '../src/lib/teacher/pdf'
import { findArticle, readLink, searchTerms } from '../src/lib/teacher/wiki'

afterEach(() => vi.unstubAllGlobals())

const ns = 'xmlns:a="a" xmlns:p="p" xmlns:r="r" xmlns:w="w"'
const shape = (type: string, lines: string[]) =>
  `<p:sp><p:nvSpPr><p:nvPr><p:ph type="${type}"/></p:nvPr></p:nvSpPr><p:txBody>${lines.map((l) => `<a:p><a:r><a:t>${l}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`

test('reads slides in the order they are shown, with the right notes', async () => {
  const zip = new JSZip()
  zip.file('ppt/presentation.xml', `<p:presentation ${ns}><p:sldIdLst><p:sldId r:id="rId2"/><p:sldId r:id="rId1"/></p:sldIdLst></p:presentation>`)
  zip.file('ppt/_rels/presentation.xml.rels', `<Relationships><Relationship Id="rId1" Type="x/slide" Target="slides/slide1.xml"/><Relationship Id="rId2" Type="x/slide" Target="slides/slide2.xml"/></Relationships>`)
  zip.file('ppt/slides/slide1.xml', `<p:sld ${ns}>${shape('title', ['Second'])}${shape('body', ['b one', 'b two'])}</p:sld>`)
  zip.file('ppt/slides/slide2.xml', `<p:sld ${ns}>${shape('title', ['First'])}${shape('body', ['a one'])}${shape('sldNum', ['7'])}</p:sld>`)
  zip.file('ppt/slides/_rels/slide2.xml.rels', `<Relationships><Relationship Id="rId1" Type="x/notesSlide" Target="../notesSlides/notesSlide1.xml"/></Relationships>`)
  zip.file('ppt/notesSlides/notesSlide1.xml', `<p:notes ${ns}>${shape('body', ['Say hello first.'])}</p:notes>`)
  const s = await readFile(new File([await zip.generateAsync({ type: 'arraybuffer' })], 'deck.pptx'))
  expect(s.kind === 'text' && s.data).toBe('## First\n- a one\n\nSay hello first.\n\n## Second\n- b one\n- b two')
})

test('keeps headings and lists of a Word file', async () => {
  const p = (text: string, props = '') => `<w:p><w:pPr>${props}</w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`
  const zip = new JSZip()
  zip.file('word/document.xml', `<w:document ${ns}><w:body>${p('Cells', '<w:pStyle w:val="Heading1"/>')}${p('All life is made of cells.')}${p('Nucleus', '<w:numPr/>')}${p('Membrane', '<w:numPr/>')}</w:body></w:document>`)
  const s = await readFile(new File([await zip.generateAsync({ type: 'arraybuffer' })], 'notes.docx'))
  expect(s.kind === 'text' && s.data).toBe('# Cells\n\nAll life is made of cells.\n\n- Nucleus\n- Membrane')
})

test('turns a web page into notes without its menus', () => {
  const { text } = pageToMarkdown('<html><head><title>T</title></head><body><nav>Menu</nav><main><h1>Tides</h1><p>The moon pulls the sea.</p><ul><li>High</li></ul><script>x()</script></main></body></html>')
  expect(text).toContain('# Tides')
  expect(text).toContain('- High')
  expect(text).not.toMatch(/Menu|x\(\)/)
})

test('puts PDF text back into lines and paragraphs', () => {
  const item = (str: string, x: number, y: number, size = 10) => ({ str, transform: [size, 0, 0, size, x, y], width: str.length * size * 0.5, hasEOL: false })
  const lines = toLines([item('Volcanoes', 50, 700, 20), item('Lava is', 50, 660), item('hot rock.', 90, 660), item('It flows down the side of the hill.', 50, 648)] as never, 1)
  const md = linesToMarkdown(lines, [{ width: 600, height: 800 }])
  expect(md).toMatch(/^#+ Volcanoes/)
  expect(md).toContain('Lava is hot rock. It flows')
})

test('page ranges', async () => {
  expect(parseRange('1-3, 5', 10)).toEqual([0, 1, 2, 4])
  expect(() => parseRange('20', 10)).toThrow()
  const m = { sources: [{ kind: 'topic' as const, name: 'x' }] }
  expect((await applyPageRanges(m)).sources).toEqual(m.sources)
})

test('knows what to look up', () => {
  expect(searchTerms('How do volcanoes work?')).toBe('volcanoes')
  expect(searchTerms('Teach me about the Moon')).toBe('Moon')
})

const reply = (body: unknown) => ({ ok: true, status: 200, json: async () => body, headers: new Headers() }) as Response

test('looks a topic up on Wikipedia', async () => {
  const long = '<p>A volcano is an opening in the crust of a planet.</p>'.repeat(60)
  const asked: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url)
    if (url.includes('list=search')) return reply({ query: { search: [{ title: 'Volcano' }] } })
    return reply({ parse: { title: 'Volcano', text: `<div class="mw-parser-output">${long}</div>` } })
  })
  const a = await findArticle('Volcanoes', true)
  expect(a.url).toBe('https://simple.wikipedia.org/wiki/Volcano')
  expect(a.text).toContain('opening in the crust')
  expect(asked.every((u) => new URL(u).hostname === 'simple.wikipedia.org')).toBe(true)
})

test('says why a link cannot be read', async () => {
  vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('blocked')))
  await expect(readLink('https://example.com/a')).rejects.toThrow(/example\.com does not let/)
  await expect(findArticle('Volcanoes', false)).rejects.toThrow(/internet/)
})

test('maths and gaps are read out in words', () => {
  expect(speakable('$x^2$ and _____')).toBe('x squared and blank ')
  expect(speakable('light → sugar')).toBe('light leads to sugar')
})
