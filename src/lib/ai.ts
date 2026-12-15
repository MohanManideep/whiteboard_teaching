import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { partialParse } from '@anthropic-ai/sdk/_vendor/partial-json-parser/parser'
import type { z } from 'zod/v4'
import { isTopicOnly, materialBlocks, type Material, type Source } from './material'
import { callOther, provider, ProviderError, testOtherKey, type Activity, type ProviderId, type Turn } from './providers'
import {
  AnswerSchema,
  GradeSchema,
  LessonSchema,
  OutlineSchema,
  QuizSchema,
  StepSchema,
  type Answer,
  type Grade,
  type Lesson,
  type Outline,
  type Quiz,
  type Step,
} from './schema'

import type * as Beta from "@anthropic-ai/sdk/resources/beta/messages/messages"

export interface TutorSettings {
  provider: ProviderId
  apiKey: string
  model: string
  level: string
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
  })
  recordTokens(p, settings.model, r.inputTokens, 0, r.cachedTokens, r.outputTokens)
  try {
    return schema.parse(JSON.parse(r.text))
  } catch {
    throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  }
}

const SYSTEM = `You are a patient, expert tutor teaching on a whiteboard.
Teach from the study material the learner provides. If something is not in the material, say so briefly and explain from general knowledge only when it helps understanding. When the learner gives only a topic, teach it from your own knowledge and be accurate.
Teach step by step: start simple, build up, use concrete examples, and connect each step to the previous one.
Whiteboard items are like real board notes: short phrases, key formulas, small diagrams. Put the full explanation in the narration.
Write math in LaTeX. Never invent page numbers or quotes.`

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
  })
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
    })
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
      ? 'Plan a short course on this. Split it into teachable topics, in learning order. Return the outline.'
      : 'Split this material into teachable topics, in learning order. Return the outline.',
    OutlineSchema,
  )
}

/**
 * Streams a lesson: `onSteps` is called with each newly finished step list,
 * so the first steps can be shown while the rest are still being written.
 */
export async function makeLesson(
  settings: TutorSettings,
  material: Material,
  topic: string,
  focus: string,
  onSteps: (title: string, steps: Step[]) => void,
): Promise<Lesson> {
  const extra = focus.trim() ? `\nThe learner especially wants: ${focus.trim()}` : ''
  const instruction = `Teach this topic on the whiteboard, step by step: "${topic}".${extra}\nReturn the lesson.`
  let shown = 0
  const onJson = (json: string) => {
    let partial: Partial<Lesson> | undefined
    try {
      partial = partialParse(json) as Partial<Lesson>
    } catch {
      return
    }
    const steps = partial?.steps ?? []
    // Every step except the last is complete once a later one has started.
    const done = steps.slice(0, -1).filter((s) => StepSchema.safeParse(s).success)
    if (done.length > shown) {
      shown = done.length
      onSteps(partial?.title ?? topic, done)
    }
  }
  if (settings.provider !== 'anthropic') {
    return askOther(settings, material, instruction, LessonSchema, [], onJson)
  }
  const stream = client(settings.apiKey).beta.messages.stream({
    model: settings.model,
    max_tokens: 32000,
    system: SYSTEM,
    messages: baseMessages(settings, material, [], instruction),
    output_config: { effort: 'medium', format: betaZodOutputFormat(LessonSchema) },
    ...fallbackParams(settings.model),
  })
  let json = ''
  stream.on('text', (delta) => {
    json += delta
    onJson(json)
  })
  const message = await stream.finalMessage()
  recordUsage(message.model, message.usage)
  checkStop(message.stop_reason)
  if (!message.parsed_output) throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  return message.parsed_output as Lesson
}

function lessonContext(lesson: Lesson, current: Step): string {
  return (
    `We are in the lesson "${lesson.title}". Steps: ${lesson.steps.map((s, i) => `${i + 1}. ${s.title}`).join('; ')}.\n` +
    `The board currently shows the step "${current.title}". The narration was: ${current.narration}`
  )
}

export function answerQuestion(
  settings: TutorSettings,
  material: Material,
  lesson: Lesson,
  current: Step,
  question: string,
  previous: { question: string; reply: string }[],
): Promise<Answer> {
  const history: Turn[] = previous.flatMap((p) => [
    { role: 'user' as const, text: p.question },
    { role: 'assistant' as const, text: p.reply },
  ])
  return ask(
    settings,
    material,
    `${lessonContext(lesson, current)}\n\nThe learner asks: ${question}\nAnswer it and, if it helps, draw on the board.`,
    AnswerSchema,
    history,
  )
}

export function gradeAnswer(
  settings: TutorSettings,
  material: Material,
  lesson: Lesson,
  current: Step,
  answer: string,
): Promise<Grade> {
  return ask(
    settings,
    material,
    `${lessonContext(lesson, current)}\n\nYou asked the check question: "${current.check}"\nThe learner answered: "${answer}"\n` +
      'Grade the answer kindly but honestly, explain the correct idea, and draw it on the board if that helps.',
    GradeSchema,
  )
}

export function makeQuiz(settings: TutorSettings, material: Material, lesson: Lesson): Promise<Quiz> {
  return ask(
    settings,
    material,
    `The learner just finished the lesson "${lesson.title}" with these steps: ` +
      `${lesson.steps.map((s) => `${s.title}: ${s.narration}`).join(' | ')}\n` +
      'Write a short end-of-lesson quiz and the key takeaways. Vary which option is correct.',
    QuizSchema,
  )
}

export function friendlyError(err: unknown): string {
  if (err instanceof ProviderError) {
    const msg = err.message.toLowerCase()
    if (err.status === 401 || (err.status === 400 && msg.includes('api key'))) return 'Your API key was not accepted. Please check it and try again.'
    if (err.status === 403) return 'Your API key does not have access to this model or feature.'
    if (err.status === 404) return 'This model is not available for your API key. Pick another model in Settings.'
    if (err.status === 429) return msg.includes('quota') || msg.includes('billing') ? 'Your account is out of credit or quota.' : 'Rate limit reached. Wait a minute and try again.'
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
