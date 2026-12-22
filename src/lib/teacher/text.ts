/** Plain text tools for the built-in teacher: no AI, just rules and word counts. */

const STOP = new Set(
  (
    'a about above across after again against all almost along already also although always am among an and another any anything are around as at away back be ' +
    'became because become becomes been before began being below between both but by came can cannot come comes could did do does doing done down due during ' +
    'each early either else end enough etc even ever every example few first following follows for form former found from full further gave general generally get ' +
    'give given gives go goes going good got great had has have having he help helps her here hers high him his how however i if important in include included ' +
    'includes including instead into is it its itself just keep kind know known large largely last late later least left less let like likely little long longer ' +
    'low made main mainly make makes making many may me means might more most mostly much must my near nearly need needs neither never new next no nor not now ' +
    'number of off often old on once one ones only onto or order other others our out over own part parts particular per perhaps place point possible put ' +
    'quite rather really refers related same second see seen several shall she should show shown shows similar simple simply since small so some something ' +
    'sometimes soon still such take taken takes than that the their them then there therefore these they thing things third this those though three through ' +
    'throughout thus time to today together too took toward towards two type types under until up upon us use used useful uses using usually value various ' +
    'very via want was way ways we well went were what when where whether which while who whole whom whose why will with within without word words would year ' +
    'years yet you your called based different result results example examples case cases term common commonly especially four five six century people day ' +
    'work works working worked break breaks broke broken apart rise rises rising fall falls increase increases increased decrease decreases decreased change changes changed ' +
    'move moves moved happen happens happened need needed help helped build builds built grow grows grew allow allows allowed contain contains contained consist consists ' +
    'require requires required provide provides provided create creates created reach reaches reached turn turns turned hold holds held keeps kept run runs ran ' +
    'say says said seem seems find finds ask asks asked try tries tried think thinks thought believe believed write written wrote read discovered showed won lost ' +
    'important possible able certain likely high low big great main special real true ' +
    'typically occur occurs caused cause causes lead leads considered referred began start started set across amount process'
  ).split(' '),
)

export const isStop = (w: string, lang = 'en') => STOP.has(w.toLowerCase()) || (lang !== 'en' && w.length <= 4)

/** Words of a text, with accents and other scripts kept. */
export const words = (text: string): string[] => text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) ?? []

/** A rough word stem, so "cells" matches "cell" and "converting" matches "converts". */
export function stem(w: string): string {
  let s = w.toLowerCase().replace(/[’']s$/, '').replace(/[’'-]/g, '')
  if (s.length > 5) s = s.replace(/(ational|ization|isation)$/, 'ate').replace(/(ations?|ingly|edly|ments?|ness|ings?|ies|ied|ers?|est|ed|es|ly)$/, (m) => (m === 'ies' || m === 'ied' ? 'y' : ''))
  else if (s.length > 3) s = s.replace(/([^su])s$/, '$1')
  if (s.length > 4) s = s.replace(/e$/, '')
  return s.replace(/([^aeiouls])\1$/, '$1')
}

/** The stems of the words that carry meaning. */
export const keyStems = (text: string, lang = 'en'): string[] => words(text).filter((w) => (w.length > 1 || /\d/.test(w)) && !isStop(w, lang)).map(stem)

const ABBREV = /\b(?:e\.g|i\.e|etc|vs|cf|approx|ca|c|Dr|Mr|Mrs|Ms|Prof|St|Fig|fig|Eq|No|Vol|pp|p|al|Inc|Jr|Sr|U\.S|U\.K|[A-Z])\.$/

/** Splits text into sentences, without breaking at abbreviations, initials or decimals. */
export function sentences(text: string): string[] {
  const out: string[] = []
  let current = ''
  for (const piece of text.replace(/\s+/g, ' ').split(/(?<=[.!?…]["'”’)\]]?)\s+(?=["'“‘(\[]?[\p{Lu}\p{N}$\p{Lo}])|(?<=[。！？।])\s*/u)) {
    current = current ? `${current} ${piece}` : piece
    if (ABBREV.test(current)) continue
    out.push(current.trim())
    current = ''
  }
  if (current.trim()) out.push(current.trim())
  return out.filter(Boolean)
}

/** Takes out what nobody would say aloud: citations, pronunciations, asides in brackets. */
export function clean(text: string): string {
  let s = text
    .replace(/\[(?:\d+|[a-z]|note \d+|citation needed|clarification needed|update)\]/gi, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\*\*|__|`/g, '')
  // Brackets, innermost first, but never inside $math$.
  const math: string[] = []
  s = s.replace(/\$[^$]+\$/g, (m) => `\u0001${math.push(m) - 1}\u0001`)
  for (let i = 0; i < 3; i++) s = s.replace(/\s*\([^()]*\)/g, '')
  s = s.replace(/\s*\[[^\]]*\p{L}{3}[^\]]*\]/gu, '')
  s = s.replace(/\u0001(\d+)\u0001/g, (_, n: string) => math[Number(n)])
  return s
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
}

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length
export const capital = (s: string) => s.replace(/^(\s*["“‘']?)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase())
export const dropArticle = (s: string) => s.replace(/^(?:the|an?)\s+/i, '')

/** Words that must not end a short note. */
const WEAK_END =
  /[\s,;:–-]+(?:a|an|the|and|or|but|nor|of|in|on|at|to|by|for|from|with|as|into|onto|over|under|about|between|through|during|than|then|that|which|who|whose|whom|where|when|while|if|because|so|is|are|was|were|be|been|being|has|have|had|can|could|may|might|will|would|should|must|do|does|did|not|no|its|their|his|her|our|your|my|this|these|those|such|very|more|most|each|every|some|any|both|either|also|only|using|within|without|against|per|via|called|like)$/i

/** Cuts text to a length at the end of a thought, not in the middle of one. */
export function gist(text: string, max: number): string {
  let s = text.trim().replace(/[.!?;:,]+$/, '')
  if (s.length > max) {
    // A comma inside a list ("oxygen, hydrogen and ...") does not end a thought.
    const inList = (i: number) => /^,\s+(?:and\s+|or\s+)?[^\s,]+(?:\s[^\s,]+)?(?:,|\s(?:and|or)\s|$)/.test(s.slice(i))
    const before = (re: RegExp, least: number) => [...s.matchAll(re)].map((m) => m.index).filter((i) => i <= max && i >= max * least && !inList(i)).pop()
    // Best: the end of a clause. Then: before a preposition. Last: between two words.
    const at =
      before(/(?:[,;:]|\s[–—-])\s|\s(?=(?:that|which|who|because|while|whereas|where|when|although|so that|in order to|by means of|such as|(?:by|in|of|to|from|through|for) which)\s)/g, 0.4) ??
      before(/\s(?=(?:in|on|at|by|for|from|with|into|through|during|between|under|over|across|within|without|after|before|and|or|but|as|to)\s)/g, 0.55) ??
      Math.max(s.lastIndexOf(' ', max), 0)
    s = s.slice(0, at || max)
  }
  // A cut through $math$ would show raw LaTeX.
  if ((s.match(/\$/g) ?? []).length % 2) s = s.slice(0, s.lastIndexOf('$'))
  for (let i = 0; i < 5 && WEAK_END.test(s); i++) s = s.replace(WEAK_END, '')
  return s.replace(/[\s,;:–-]+$/, '')
}

/** The short way a teacher writes a sentence on the board: no articles, no filler. */
export function telegraph(sentence: string): string {
  return sentence
    .replace(/^(?:However|Therefore|Thus|Moreover|Furthermore|Additionally|In addition|In fact|Indeed|Generally|Typically|Usually|Overall|Finally|Then|Also|Similarly|Consequently|As a result|For example|For instance|In general|In other words|Hence)\s*,\s*/i, '')
    .replace(/\b(?:the|an?|its|their|very|really|quite|typically|usually|generally|also|essentially|basically|primarily|mainly)\s+(?=\p{L})/giu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export interface Phrase {
  text: string
  stems: string[]
  count: number
  score: number
}

/** Words that say too little to be a term on their own. */
const VAGUE = /^(?:top|bottom|far|near|side|sides|base|part|parts|place|places|area|areas|region|time|times|way|ways|kind|kinds|type|types|form|forms|number|numbers|amount|group|groups|lot|lots|movement|rank|example|examples|thing|things|case|cases|end|start|beginning|result|results|size|large|small|high|low|big|long|short|new|old|great|good|main|different|important|common|famous|\p{L}{2,}ed)$/iu

/** The terms a text is about: runs of meaningful words, weighted by how often and how prominently they come up. */
export function keyPhrases(text: string, lang = 'en', title = ''): Phrase[] {
  const found = new Map<string, Phrase & { forms: Map<string, number> }>()
  const titleStems = new Set(keyStems(title, lang))
  const plain = text.replace(/\$[^$]*\$/g, ' | ')
  const small = new Set(words(plain))
  for (const chunk of plain.split(/[^\p{L}\p{M}\p{N}'’\s-]+/u)) {
    let run: string[] = []
    const flush = () => {
      while (run.length && /^\d+$/.test(run[0])) run.shift()
      if (run.length && run.length <= 3) {
        const joined = run.join(' ')
        const stems = run.map(stem)
        const key = stems.join(' ')
        if (joined.length > 2 && !/^\d/.test(joined) && !(lang === 'en' && VAGUE.test(joined))) {
          const p = found.get(key) ?? { text: joined, stems, count: 0, score: 0, forms: new Map() }
          p.count++
          p.forms.set(joined, (p.forms.get(joined) ?? 0) + 1)
          found.set(key, p)
        }
      }
      run = []
    }
    for (const w of chunk.split(/\s+/)) {
      if (!w) continue
      // Verbs and adverbs end a term: "plants quickly absorbing" is not one.
      if (isStop(w, lang) || (lang === 'en' && /(?:ly|ing|ized|ised)$/.test(w) && w.length > 5)) flush()
      else run.push(w)
    }
    flush()
  }
  const list = [...found.values()].map((p) => {
    const best = [...p.forms.entries()].sort((a, b) => b[1] - a[1])[0][0]
    // Lower case unless its first word is always written with a capital (a name).
    const first = best.split(' ')[0]
    p.text = small.has(first.toLowerCase()) && !/\s\p{Lu}/u.test(best) ? first.toLowerCase() + best.slice(first.length) : best
    const inTitle = p.stems.some((s) => titleStems.has(s)) ? 1.3 : 1
    // Seen once and ending in s, it may be a verb: "magma collects".
    const unsure = p.count === 1 && p.stems.length > 1 && /[^s]s$/.test(best) ? 0.5 : 1
    p.score = p.count * (1 + 0.45 * (p.stems.length - 1)) * inTitle * unsure
    return p
  })
  return list.sort((a, b) => b.score - a.score)
}

const LANGS: Record<string, string> = {
  en: 'the and of to in is that for are with as was by this',
  de: 'der die und das ist von den mit ein eine nicht werden auf dem zu',
  fr: 'le la les des est et une dans que pour qui sur par du au',
  es: 'el los las una que es por con para del como se en la más',
  it: 'il che di una per è con non sono del della gli nel alla',
  pt: 'os uma não para com são dos das que por mais como em ao',
  nl: 'de het een van en is dat op zijn met voor niet door',
}

/** The language of a text, from its script or its most common small words. */
export function detectLanguage(text: string): string {
  const sample = text.slice(0, 6000)
  const scripts: [RegExp, string][] = [
    [/\p{Script=Devanagari}/gu, 'hi'], [/\p{Script=Telugu}/gu, 'te'], [/\p{Script=Tamil}/gu, 'ta'], [/\p{Script=Bengali}/gu, 'bn'],
    [/\p{Script=Arabic}/gu, 'ar'], [/\p{Script=Cyrillic}/gu, 'ru'], [/[\p{Script=Hiragana}\p{Script=Katakana}]/gu, 'ja'],
    [/\p{Script=Hangul}/gu, 'ko'], [/\p{Script=Han}/gu, 'zh'], [/\p{Script=Greek}/gu, 'el'],
  ]
  const letters = sample.match(/\p{L}/gu)?.length ?? 0
  for (const [re, lang] of scripts) if ((sample.match(re)?.length ?? 0) > letters * 0.3) return lang
  const all = words(sample.toLowerCase())
  let best = 'en'
  let most = 0
  for (const [lang, small] of Object.entries(LANGS)) {
    const set = new Set(small.split(' '))
    const n = all.filter((w) => set.has(w)).length
    if (n > most) {
      most = n
      best = lang
    }
  }
  return best
}

/** Repeatable "random" choice, so the same material always gives the same lesson. */
export function seeded(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

export function shuffled<T>(list: T[], random: () => number): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
