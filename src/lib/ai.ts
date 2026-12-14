import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import type { z } from 'zod/v4'
import { documentBlock, type Material } from './material'
import { AnswerSchema, LessonSchema, OutlineSchema, type Answer, type Lesson, type Outline, type Step } from './schema'

export const MODELS = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5 (best)' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5 (faster)' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5 (cheapest)' },
] as const

export type ModelId = (typeof MODELS)[number]['id']

export interface TutorSettings {
  apiKey: string
  model: ModelId
  level: string
}

const SYSTEM = `You are a patient, expert tutor teaching on a whiteboard.
You teach only from the study material the learner provides. If something is not in the material, say so briefly and explain from general knowledge only when it helps understanding.
Teach step by step: start simple, build up, use concrete examples, and connect each step to the previous one.
Whiteboard items are like real board notes: short phrases, key formulas, small diagrams. Put the full explanation in the narration.
Write math in LaTeX. Never invent page numbers or quotes.`

function client(apiKey: string): Anthropic {
  // The key stays in this browser and is sent only to Anthropic's API.
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 })
}

async function ask<T>(
  settings: TutorSettings,
  material: Material,
  instruction: string,
  schema: z.ZodType<T>,
  history: Anthropic.MessageParam[] = [],
): Promise<T> {
  const messages: Anthropic.MessageParam[] = [
    {
      role: 'user',
      content: [documentBlock(material), { type: 'text', text: `Learner level: ${settings.level || 'beginner'}.` }],
    },
    { role: 'assistant', content: 'I have read the material and I am ready to teach it.' },
    ...history,
    { role: 'user', content: instruction },
  ]
  const response = await client(settings.apiKey).messages.parse({
    model: settings.model,
    max_tokens: 16000,
    system: SYSTEM,
    messages,
    output_config: { effort: 'medium', format: zodOutputFormat(schema) },
  })
  if (response.stop_reason === 'refusal') {
    throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error('The answer was too long and got cut off. Try a narrower topic.')
  }
  if (!response.parsed_output) throw new Error('The AI returned an answer in an unexpected format. Please try again.')
  return response.parsed_output
}

export function makeOutline(settings: TutorSettings, material: Material): Promise<Outline> {
  return ask(
    settings,
    material,
    'Split this material into teachable topics, in learning order. Return the outline.',
    OutlineSchema,
  )
}

export function makeLesson(settings: TutorSettings, material: Material, topic: string, focus: string): Promise<Lesson> {
  const extra = focus.trim() ? `\nThe learner especially wants: ${focus.trim()}` : ''
  return ask(
    settings,
    material,
    `Teach this topic on the whiteboard, step by step: "${topic}".${extra}\nReturn the lesson.`,
    LessonSchema,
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
  const context =
    `We are in the lesson "${lesson.title}". Steps so far: ${lesson.steps.map((s, i) => `${i + 1}. ${s.title}`).join('; ')}.\n` +
    `The board currently shows the step "${current.title}". The narration was: ${current.narration}`
  const history: Anthropic.MessageParam[] = previous.flatMap((p) => [
    { role: 'user' as const, content: p.question },
    { role: 'assistant' as const, content: p.reply },
  ])
  return ask(
    settings,
    material,
    `${context}\n\nThe learner asks: ${question}\nAnswer it and, if it helps, draw on the board.`,
    AnswerSchema,
    history,
  )
}

export function friendlyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return 'Your API key was not accepted. Please check it and try again.'
  if (err instanceof Anthropic.PermissionDeniedError) return 'Your API key does not have access to this model.'
  if (err instanceof Anthropic.RateLimitError) return 'Rate limit reached. Wait a minute and try again.'
  if (err instanceof Anthropic.BadRequestError) {
    const msg = err.message.toLowerCase()
    if (msg.includes('credit')) return 'Your Anthropic account is out of credit.'
    if (msg.includes('too long') || msg.includes('too large') || msg.includes('page')) {
      return 'This material is too large for one request. Try a smaller file.'
    }
    return `The request was rejected: ${err.message}`
  }
  if (err instanceof Anthropic.InternalServerError) return 'The AI service is busy right now. Please try again shortly.'
  if (err instanceof Anthropic.APIConnectionError) return 'Could not reach the AI service. Check your internet connection.'
  if (err instanceof Error) return err.message
  return 'Something went wrong. Please try again.'
}
