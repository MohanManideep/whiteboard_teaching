import type { Source } from '../material'
import { htmlToMarkdown, pageToMarkdown } from './html'
import { keyStems } from './text'

/** Wikipedia's free, public API: no key, and it may be called straight from the browser. */
type Site = string
const api = (site: Site, params: Record<string, string>) =>
  `https://${site}.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`

const TIMEOUT_MS = 20_000
const RETRY_MS = 3_000
const OFFLINE = 'Could not reach Wikipedia. Check your internet connection or try again in a minute, or use a ready-made lesson or your own files.'

async function getJson<T>(url: string): Promise<T> {
  const get = () => fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  let res: Response
  try {
    res = await get()
  } catch {
    // When Wikipedia is busy the browser only reports a failed request, so give it one more chance.
    if (!navigator.onLine) throw new Error(OFFLINE)
    await new Promise((r) => setTimeout(r, RETRY_MS))
    res = await get().catch(() => {
      throw new Error(OFFLINE)
    })
  }
  if (!res.ok) throw new Error(res.status === 429 ? 'Wikipedia is busy. Wait a moment and try again.' : OFFLINE)
  return (await res.json()) as T
}

export interface Article {
  site: Site
  title: string
  url: string
  text: string
}

async function search(site: Site, query: string, limit = 5): Promise<{ title: string; snippet: string }[]> {
  const r = await getJson<{ query?: { search?: { title: string; snippet?: string }[] } }>(
    api(site, { action: 'query', list: 'search', srsearch: query, srlimit: String(limit), srprop: 'snippet' }),
  )
  return (r.query?.search ?? []).map((x) => ({ title: x.title, snippet: x.snippet ?? '' }))
}

async function article(site: Site, title: string): Promise<Article | null> {
  const r = await getJson<{ parse?: { title: string; text: string }; error?: unknown }>(
    api(site, { action: 'parse', page: title, prop: 'text', redirects: '1', disableeditsection: '1', disabletoc: '1', disablelimitreport: '1' }),
  )
  if (!r.parse?.text) return null
  const doc = new DOMParser().parseFromString(r.parse.text, 'text/html')
  // A page that only lists other meanings of the word is not an article.
  if (doc.querySelector('#disambigbox, .disambigbox, .dmbox-disambig')) return null
  const root = doc.querySelector('.mw-parser-output') ?? doc.body
  return {
    site,
    title: r.parse.title,
    url: `https://${site}.wikipedia.org/wiki/${encodeURIComponent(r.parse.title.replace(/ /g, '_'))}`,
    text: htmlToMarkdown(root),
  }
}

/** Search results that share words with what was asked; the best match first. */
function relevant(query: string, results: { title: string }[]): string[] {
  const wanted = new Set(keyStems(query))
  if (!wanted.size) return results.map((r) => r.title)
  return results
    .map((r, i) => {
      const t = keyStems(r.title)
      const shared = t.filter((s) => wanted.has(s)).length
      return { title: r.title, score: shared / Math.max(1, wanted.size) + shared / Math.max(1, t.length) - i * 0.05, shared }
    })
    .filter((x) => x.shared > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.title)
}

const LONG_ENOUGH = 1500

/** What to look for in "how do volcanoes work?" or "teach me about gravity". */
export const searchTerms = (topic: string) =>
  topic
    .trim()
    .replace(/[?!.]+$/, '')
    .replace(/^(?:please\s+)?(?:teach me(?: about)?|explain(?: to me)?|tell me about|i want to learn(?: about)?|learn(?: about)?|introduction to|intro to|basics of|what (?:is|are|was|were)|who (?:is|was|were)|how (?:do|does|did)|why (?:do|does|did|is|are))\s+/i, '')
    .replace(/\s+(?:works?|happens?|explained|for beginners|basics)$/i, '')
    .replace(/^(?:the|an?)\s+(?=\S)/i, '')

const LANG_BY_SCRIPT: [RegExp, string][] = [
  [/\p{Script=Devanagari}/u, 'hi'], [/\p{Script=Telugu}/u, 'te'], [/\p{Script=Tamil}/u, 'ta'], [/\p{Script=Bengali}/u, 'bn'], [/\p{Script=Arabic}/u, 'ar'],
  [/\p{Script=Cyrillic}/u, 'ru'], [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, 'ja'], [/\p{Script=Hangul}/u, 'ko'], [/\p{Script=Han}/u, 'zh'], [/\p{Script=Greek}/u, 'el'],
]

/** Finds an article on a topic. Beginners get Simple English Wikipedia first, when its article says enough. */
export async function findArticle(topic: string, simple: boolean): Promise<Article> {
  const query = searchTerms(topic) || topic
  const other = LANG_BY_SCRIPT.find(([re]) => re.test(query))?.[1]
  const sites = other ? [other] : simple ? ['simple', 'en'] : ['en']
  let short: Article | null = null
  for (const site of sites) {
    const results = await search(site, query)
    const titles = other ? results.map((r) => r.title) : relevant(query, results)
    // Simple English is small: take only a page that is really about the topic.
    for (const t of titles.slice(0, site === 'simple' ? 1 : 3)) {
      if (site === 'simple' && !keyStems(query).every((s) => keyStems(t).includes(s))) break
      const a = await article(site, t)
      if (!a) continue
      if (a.text.length >= LONG_ENOUGH) return a
      if (!short || a.text.length > short.text.length) short = a
    }
  }
  if (short && short.text.length > 300) return short
  throw new Error(`I could not find an article about "${topic}". Try other words, or add your own notes or files.`)
}

export function articleSource(a: Article): Source {
  return { kind: 'text', name: `${a.site === 'simple' ? 'Simple Wikipedia' : 'Wikipedia'}: ${a.title}`, url: a.url, data: a.text, sizeBytes: new Blob([a.text]).size }
}

/** Reads a web link without AI. Wikipedia always works; other sites only when they allow it. */
export async function readLink(raw: string): Promise<Source> {
  const url = new URL(raw)
  const wiki = /^([a-z-]+)(?:\.m)?\.wikipedia\.org$/.exec(url.hostname)
  const page = /^\/wiki\/(.+)$/.exec(url.pathname)
  if (wiki && page) {
    const a = await article(wiki[1], decodeURIComponent(page[1]).replace(/_/g, ' '))
    if (!a) throw new Error(`Could not read ${raw}. It may be a list of meanings instead of an article.`)
    return articleSource(a)
  }
  const blocked = `${url.hostname} does not let other apps read its pages. Save the page as a PDF and upload it, or copy its text into "Paste".`
  let body: string
  let type: string
  try {
    const res = await fetch(raw, { signal: AbortSignal.timeout(TIMEOUT_MS), credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (!res.ok) throw new Error('status')
    type = res.headers.get('content-type') ?? ''
    body = await res.text()
  } catch {
    throw new Error(blocked)
  }
  const parsed = /html/i.test(type) || /^\s*<(?:!doctype|html)/i.test(body) ? pageToMarkdown(body) : { title: '', text: body }
  if (parsed.text.trim().length < 200) throw new Error(`${raw} has too little text to teach from.`)
  return { kind: 'text', name: parsed.title || url.hostname, url: raw, data: parsed.text, sizeBytes: new Blob([parsed.text]).size }
}

/** The opening of the article that best matches a question, for questions the material does not answer. */
export async function lookUp(question: string, topic: string): Promise<{ title: string; text: string } | null> {
  const q = searchTerms(question)
  const wanted = keyStems(q)
  if (!wanted.length) return null
  for (const query of [q, `${q} ${topic}`]) {
    const best = relevant(q, await search('en', query, 5))[0]
    if (!best) continue
    const a = await article('en', best)
    if (!a) continue
    const intro = a.text.split(/\n\n(?=#)/)[0]
    if (intro.length > 80) return { title: a.title, text: intro }
  }
  return null
}
