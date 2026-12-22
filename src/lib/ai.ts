import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { partialParse } from '@anthropic-ai/sdk/_vendor/partial-json-parser/parser'
import type { z } from 'zod/v4'
import { isTopicOnly, materialBlocks, type Material, type Source } from './material'
import { callOther, provider, ProviderError, testOtherKey, type Activity, type ProviderId, type Turn } from './providers'
import {
  LessonSchema,
  OutlineSchema,
  PageSchema,
  type Lesson,
  type Outline,
  type Page,
} from './schema'

import type * as Beta from "@anthropic-ai/sdk/resources/beta/messages/messages"

export interface TutorSettings {
  provider: ProviderId
  apiKey: string
  model: string
  level: string
  /** Stops the request when the learner cancels. */
  signal?: AbortSignal
}

/** Running cost of all requests in this browser tab, in US dollars. */
type UsageListener = (dollars: number) => void
let usageListener: UsageListener | null = null
export function onUsage(listener: UsageListener | null) {
  usageListener = listener
}

let activityListener: ((a: Activity) => void) | null = null
export function onActivity(listener: ((a: Activity) => void) | null) {
  activityListener = listener
}
const activity = (a: Activity) => activityListener?.(a)

function recordTokens(p: ProviderId, model: string, input: number, cacheWrite: number, cacheRead: number, output: number) {
  const price = provider(p).models.find((m) => model.startsWith(m.id))
  if (price?.input === undefined || price.output === undefined) return
  const weighted = input + cacheWrite * 1.25 + cacheRead * 0.1
  usageListener?.((weighted * price.input + output * price.output) / 1_000_000)
}

function recordUsage(model: string, usage: Beta.BetaUsage) {
  recordTokens('anthropic', model, usage.input_tokens ?? 0, usage.cache_creation_input_tokens ?? 0, usage.cache_read_input_tokens ?? 0, usage.output_tokens ?? 0)
}

const INTRO_DOCS = 'I have read the material and I am ready to teach it.'
const INTRO_TOPIC = 'I am ready to teach this topic.'

/** OpenAI and Gemini: one request, the result parsed and checked against the schema. */
async function askOther<T>(
  settings: TutorSettings,
  material: Material,
  instruction: string,
  schema: z.ZodType<T>,
  history: Turn[] = [],
  onText?: (text: string) => void,
  effort: 'low' | 'medium' = 'low',
): Promise<T> {
  const p = settings.provider as 'openai' | 'gemini'
  const r = await callOther({
    provider: p,
    apiKey: settings.apiKey,
    model: settings.model,
    system: SYSTEM,
    material,
    intro: `Learner level: ${settings.level || 'beginner'}.`,
    history: [{ role: 'assistant', text: isTopicOnly(material) ? INTRO_TOPIC : INTRO_DOCS }, ...history],
    instruction,
    schema,
    onText,
    onActivity: activity,
    signal: settings.signal,
    effort,
  })
  recordTokens(p, settings.model, r.inputTokens, 0, r.cachedTokens, r.outputTokens)
  try {
    return schema.parse(JSON.parse(r.text))
  } catch {
    throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  }
}

const SYSTEM = `You are a warm, expert teacher giving a live lesson at a classroom whiteboard. The learner sees only the board and hears your voice, as if sitting in your class.
Teach from the study material the learner provides. If something is not in the material, say so briefly and explain from general knowledge only when it helps understanding. When the learner gives only a topic, teach it from your own knowledge and be accurate.
Never invent page numbers or quotes.`

/** How a lesson at the board works. Shared by lessons, answers and feedback. */
const BOARD_RULES = `How the board works: a lesson is a few boards. Each board is a list of beats. In every beat you say one or two short spoken sentences while doing ONE thing on the board:
- title: write the board's title (always the first beat of a board)
- write: write a short note: a keyword, a short phrase or a list item (at most about 40 characters)
- formula: write one formula
- sketch: draw a simple diagram, or add parts to one already on the board
- plot: draw a graph of a function
- point: point at something already on the board: circle it, underline it, draw an arrow to it, highlight it or tick it
- talk: just talk, the board does not change

Teach like a great teacher, not a narrator:
- Your voice does the explaining. The board only holds keywords, formulas and small drawings. Never read the board text out word for word: say what it means, why it matters, and give an everyday example or analogy.
- Build up step by step. Draw a diagram piece by piece over several beats, explaining each piece as it appears.
- After writing or drawing something important, point at it while you explain it ("this arrow here...", "notice this term..."). Point at least twice on every board, including at parts of your diagrams.
- Use a tiny worked example with real numbers when it helps.
- Speak naturally and warmly, in short sentences, like talking to one student. Sometimes ask a question and then answer it. Say math in words (say "x squared"), never LaTeX.
- Keep every board uncluttered: the title, at most 6 short notes or formulas, and at most one diagram or graph. Start a new board when the idea changes.
- A board may end with one quick multiple-choice check question. Give 3 or 4 short options, the index of the right one, and why it is right. Vary which option is right. If a board has no question, leave "check" and "why" empty, "options" empty and "answer" 0.
- Diagrams are tiny and simple, like a teacher's quick sketch: a few circles, boxes, arrows, lines and short labels, inside a 400 by 300 box, leaving the edges free.`

/** What makes a lesson clear and complete. A lesson is written once and then kept, so it may take its time. */
const DEPTH = `This lesson is written once and kept, so make it complete: afterwards the learner should be able to explain the topic to a friend and use it. Clear and detailed, never rushed:
- Plan 8 to 12 boards, one idea per board, each with 7 to 12 beats. A very small topic may need fewer; never pad or repeat.
- Order: a hook from everyday life; the big picture in plain words; what the learner needs to know first; the core ideas one at a time; how and why it works, step by step; a full worked example; a second, harder example or a real use; the usual mistakes and mix-ups; a recap board.
- Explain every new word in plain language the moment you first use it. Use no term, symbol or abbreviation you have not explained.
- For every fact, also say why it is so or how we know. Never leave a step out: if a learner could ask "but why?" or "where did that come from?", answer it before moving on.
- Go from concrete to abstract: first an example or picture, then the general rule, then the formula. For a formula, explain each symbol, then put real numbers in and work it out line by line.
- Give each hard idea a second explanation from another angle, such as an analogy, and say where the analogy stops being true.
- Draw on most boards: a diagram built up piece by piece, or a graph.
- Say how each board connects to the one before.
- Be accurate. Leave out anything you are not sure of, and say when something is simplified.
- Fit the learner's level: simpler words and more examples for a beginner, more precision and detail for a university student or professional.`

function client(apiKey: string): Anthropic {
  // The key stays in this browser and is sent only to Anthropic's API.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 })
}

/** Haiku has no server-side refusal fallback; the others fall back to another model if a safety check declines. */
function fallbackParams(model: string) {
  return model === 'claude-haiku-5-5'
    ? {}
    : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
}

function baseMessages(settings: TutorSettings, material: Material, history: Beta.BetaMessageParam[], instruction: string) {
  const messages: Beta.BetaMessageParam[] = [
    {
      role: 'user',
      content: [...(materialBlocks(material) as Beta.BetaContentBlockParam[]), { type: 'text', text: `Learner level: ${settings.level || 'beginner'}.` }],
    },
    { role: 'assistant', content: isTopicOnly(material) ? INTRO_TOPIC : INTRO_DOCS },
    ...history,
    { role: 'user', content: instruction },
  ]
  return messages
}

function checkStop(stop: string | null) {
  if (stop === 'refusal') throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  if (stop === 'max_tokens') throw new Error('The answer was too long and got cut off. Try a narrower topic.')
}

async function ask<T>(
  settings: TutorSettings,
  material: Material,
  instruction: string,
  schema: z.ZodType<T>,
  history: Turn[] = [],
): Promise<T> {
  if (settings.provider !== 'anthropic') return askOther(settings, material, instruction, schema, history)
  const response = await client(settings.apiKey).beta.messages.parse({
    model: settings.model,
    max_tokens: 16000,
    system: SYSTEM,
    messages: baseMessages(settings, material, history.map((t) => ({ role: t.role, content: t.text })), instruction),
    output_config: { effort: 'medium', format: betaZodOutputFormat(schema) },
    ...fallbackParams(settings.model),
  }, { signal: settings.signal })
  recordUsage(response.model, response.usage)
  checkStop(response.stop_reason)
  if (!response.parsed_output) throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  return response.parsed_output as T
}

/** Checks the key and model access without spending tokens. */
export async function testKey(p: ProviderId, apiKey: string, model: string): Promise<void> {
  if (p === 'anthropic') await client(apiKey).models.retrieve(model)
  else await testOtherKey(p, apiKey, model)
}

/**
 * Web links are turned into text notes once, with Anthropic's web fetch tool,
 * so later requests do not fetch the pages again.
 */
export async function fetchLinks(settings: TutorSettings, material: Material, onStatus: (s: string) => void): Promise<Material> {
  const sources: Source[] = []
  for (const s of material.sources) {
    if (s.kind !== 'link') {
      sources.push(s)
      continue
    }
    onStatus(`Reading ${s.name}...`)
    sources.push(await fetchLink(settings, s.url))
  }
  return { sources }
}

async function fetchLink(settings: TutorSettings, url: string): Promise<Source> {
  const prompt =
    `Fetch this page: ${url}\n\n` +
    'Then write complete study notes of its content in Markdown: every heading, definition, explanation, formula (LaTeX), example, list and table, in the original order. ' +
    'Keep all the facts; leave out navigation, ads and cookie banners. Reply with the notes only. ' +
    'If the page cannot be fetched or has no real content, reply with exactly: FETCH_FAILED'
  let text = ''
  if (settings.provider !== 'anthropic') {
    const r = await callOther({
      provider: settings.provider,
      apiKey: settings.apiKey,
      model: settings.model,
      system: 'You turn web pages into faithful study notes.',
      material: { sources: [] },
      intro: '',
      history: [],
      instruction: prompt,
      schema: null,
      web: true,
      onActivity: activity,
      signal: settings.signal,
    })
    recordTokens(settings.provider, settings.model, r.inputTokens, 0, r.cachedTokens, r.outputTokens)
    text = r.text
  } else {
    text = await fetchLinkAnthropic(settings, prompt)
  }
  if (!text.trim() || text.includes('FETCH_FAILED')) {
    throw new Error(`Could not read ${url}. The page may block bots or need a login. Try saving it as a PDF and uploading it instead.`)
  }
  return { kind: 'text', name: url, url, data: text.trim(), sizeBytes: new Blob([text]).size }
}

async function fetchLinkAnthropic(settings: TutorSettings, prompt: string): Promise<string> {
  const api = client(settings.apiKey)
  const messages: Beta.BetaMessageParam[] = [{ role: 'user', content: prompt }]
  let text = ''
  for (let turn = 0; turn < 4; turn++) {
    const response = await api.beta.messages.create({
      model: settings.model,
      max_tokens: 16000,
      messages,
      tools: [{ type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 3 }],
      output_config: { effort: 'low' },
      ...fallbackParams(settings.model),
    }, { signal: settings.signal })
    recordUsage(response.model, response.usage)
    checkStop(response.stop_reason === 'max_tokens' ? null : response.stop_reason)
    text += response.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
    if (response.stop_reason !== 'pause_turn') break
    messages.push({ role: 'assistant', content: response.content })
  }
  return text
}

export function makeOutline(settings: TutorSettings, material: Material): Promise<Outline> {
  return ask(
    settings,
    material,
    isTopicOnly(material)
      ? 'Plan a course on this. Split it into topics in learning order, from the basics up, leaving no gaps. Make each topic narrow enough to be explained in depth in one lesson. Return the outline.'
      : 'Split this material into topics, in learning order, covering everything important in it. Make each topic narrow enough to be explained in depth in one lesson. Return the outline.',
    OutlineSchema,
  )
}

/**
 * Streams a lesson: `onPages` is called with each newly finished board,
 * so the lesson can start while later boards are still being written.
 */
export async function makeLesson(
  settings: TutorSettings,
  material: Material,
  topic: string,
  focus: string,
  onPages: (title: string, language: string, pages: Page[]) => void,
): Promise<Lesson> {
  const extra = focus.trim() ? `\nThe learner especially wants: ${focus.trim()}` : ''
  const instruction =
    `Teach this topic at the whiteboard: "${topic}".${extra}\n\n${BOARD_RULES}\n\n${DEPTH}\n\n` +
    'Put a check question on about every second board. It should test understanding, not memory. Finish with the quiz: 6 to 8 multiple-choice questions, some of them applying the idea to a new situation, and the key takeaways. Return the lesson.'
  let shown = 0
  const onJson = (json: string) => {
    let partial: Partial<Lesson> | undefined
    try {
      partial = partialParse(json) as Partial<Lesson>
    } catch {
      return
    }
    const pages = partial?.pages ?? []
    // Every board except the last is complete once a later one has started.
    const finished = partial?.quiz ? pages : pages.slice(0, -1)
    const done = finished.filter((p) => PageSchema.safeParse(p).success)
    if (done.length > shown) {
      shown = done.length
      onPages(partial?.title ?? topic, partial?.language ?? 'en', done.map(tidyPage))
    }
  }
  if (settings.provider !== 'anthropic') {
    return tidy(await askOther(settings, material, instruction, LessonSchema, [], onJson, 'medium'))
  }
  const stream = client(settings.apiKey).beta.messages.stream({
    model: settings.model,
    max_tokens: 64000,
    system: SYSTEM,
    messages: baseMessages(settings, material, [], instruction),
    output_config: { effort: 'medium', format: betaZodOutputFormat(LessonSchema) },
    ...fallbackParams(settings.model),
  }, { signal: settings.signal })
  let json = ''
  stream.on('text', (delta) => {
    json += delta
    onJson(json)
  })
  const message = await stream.finalMessage()
  recordUsage(message.model, message.usage)
  checkStop(message.stop_reason)
  if (!message.parsed_output) throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  return tidy(message.parsed_output as Lesson)
}

/** Drops check and quiz questions that cannot be answered, for example without options. */
const usable = (options: string[] | undefined, answer: number | undefined) => !!options && options.length >= 2 && answer !== undefined && answer >= 0 && answer < options.length
const tidyPage = (p: Page): Page => (!p.check.trim() || usable(p.options, p.answer) ? p : { ...p, check: '', options: [], answer: 0, why: '' })
const tidy = (l: Lesson): Lesson => ({
  ...l,
  pages: l.pages.map(tidyPage),
  quiz: l.quiz && { ...l.quiz, questions: l.quiz.questions.filter((q) => usable(q.options, q.answer)) },
})

/** What the board says and shows, as plain text for follow-up requests. */
export function pageText(page: Page): string {
  return page.beats
    .map((b) => {
      const a = b.action
      const shown = a.type === 'formula' ? `[formula ${a.text}]` : a.type === 'title' || a.type === 'write' ? `[writes "${a.text}"]` : a.type === 'sketch' ? `[draws ${a.text || 'a diagram'}]` : a.type === 'plot' ? `[plots ${a.exprs.join(', ')}]` : ''
      return `${shown} ${b.say}`.trim()
    })
    .join(' ')
}

function lessonContext(lesson: Lesson, current: Page): string {
  return (
    `We are in the lesson "${lesson.title}" (boards: ${lesson.pages.map((p, i) => `${i + 1}. ${p.title}`).join('; ')}). ` +
    `Teach in the same language as the lesson (${lesson.language || 'en'}).\n` +
    `The board in front of the learner is "${current.title}": ${pageText(current)}`
  )
}

export function answerQuestion(
  settings: TutorSettings,
  material: Material,
  lesson: Lesson,
  current: Page,
  question: string,
  previous: { question: string; reply: string }[],
): Promise<Page> {
  const history: Turn[] = previous.flatMap((p) => [
    { role: 'user' as const, text: p.question },
    { role: 'assistant' as const, text: p.reply },
  ])
  return ask(
    settings,
    material,
    `${lessonContext(lesson, current)}\n\nThe learner raises a hand and asks: "${question}"\n\n${BOARD_RULES}\n\n` +
      'Answer on one new board of 3 to 7 beats: title first, explain with your voice, draw or point when it helps, and end by linking back to the lesson. No check question. Return the board.',
    PageSchema,
    history,
  )
}

/** When Google's daily free quota resets (midnight in California), in the learner's own time. */
function quotaResetTime(): string {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(now)
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  const sinceMidnight = (part('hour') * 3600 + part('minute') * 60 + part('second')) * 1000
  return new Date(now.getTime() - sinceMidnight + 86_400_000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

export function friendlyError(err: unknown): string {
  if (err instanceof ProviderError) {
    const msg = err.message.toLowerCase()
    if (err.status === 401 || (err.status === 400 && msg.includes('api key'))) return 'Your API key was not accepted. Please check it and try again.'
    if (err.status === 403) return 'Your API key does not have access to this model or feature.'
    if (err.status === 404) return 'This model is not available for your API key. Pick another model in Settings.'
    if (err.status === 429) {
      if (/PerDay/i.test(err.detail)) return `The free daily quota of this key is used up. It resets at ${quotaResetTime()} (your time).`
      if (/PerMinute/i.test(err.detail)) return 'Rate limit reached. Wait a minute and try again.'
      return msg.includes('quota') || msg.includes('billing') ? 'Your account is out of credit or quota.' : 'Rate limit reached. Wait a minute and try again.'
    }
    if (err.status >= 500) return 'The AI model is overloaded right now. Try again in a minute, or pick another model in Settings.'
    if (err.status === 0) return err.message
    return `The request was rejected: ${err.message}`
  }
  if (err instanceof Anthropic.AuthenticationError) return 'Your API key was not accepted. Please check it and try again.'
  if (err instanceof Anthropic.PermissionDeniedError) return 'Your API key does not have access to this model or feature.'
  if (err instanceof Anthropic.NotFoundError) return 'This model is not available for your API key. Pick another model in Settings.'
  if (err instanceof Anthropic.RateLimitError) return 'Rate limit reached. Wait a minute and try again.'
  if (err instanceof Anthropic.BadRequestError) {
    const msg = err.message.toLowerCase()
    if (msg.includes('credit')) return 'Your Anthropic account is out of credit.'
    if (msg.includes('too long') || msg.includes('too large') || msg.includes('page')) {
      return 'This material is too large for one request. Try a smaller file or fewer files.'
    }
    return `The request was rejected: ${err.message}`
  }
  if (err instanceof Anthropic.InternalServerError) return 'The AI service is busy right now. Please try again shortly.'
  if (err instanceof Anthropic.APIConnectionError) return 'Could not reach the AI service. Check your internet connection.'
  if (err instanceof Error) return err.message
  return 'Something went wrong. Please try again.'
}
