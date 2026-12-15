import { z } from 'zod/v4'
import type { Material } from './material'

export type ProviderId = 'anthropic' | 'openai' | 'gemini'

export interface ModelInfo {
  id: string
  label: string
  /** US dollars per million tokens, when known. */
  input?: number
  output?: number
}

export interface ProviderInfo {
  id: ProviderId
  name: string
  keyLabel: string
  keyPlaceholder: string
  keyUrl: string
  keyHost: string
  models: ModelInfo[]
  looksValid: (key: string) => boolean
}

export const PROVIDERS: ProviderInfo[] = [
  {
    id: 'anthropic',
    name: 'Anthropic (Claude)',
    keyLabel: 'Anthropic API key',
    keyPlaceholder: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHost: 'console.anthropic.com',
    models: [
      { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5 (recommended)', input: 2, output: 10 },
      { id: 'claude-opus-5-5', label: 'Opus 5.5 (best, ~2x cost)', input: 4, output: 20 },
      { id: 'claude-haiku-5-5', label: 'Haiku 5.5 (cheapest)', input: 0.1, output: 0.5 },
    ],
    looksValid: (k) => k.startsWith('sk-ant-') && k.length > 20,
  },
  {
    id: 'openai',
    name: 'OpenAI (GPT)',
    keyLabel: 'OpenAI API key',
    keyPlaceholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHost: 'platform.openai.com',
    models: [
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (recommended)', input: 2, output: 10 },
      { id: 'gpt-6.3-astra', label: 'GPT-6.3 Astra (best, ~4x cost)', input: 8, output: 40 },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna (cheapest)', input: 0.1, output: 0.5 },
    ],
    looksValid: (k) => k.startsWith('sk-') && k.length > 20,
  },
  {
    id: 'gemini',
    name: 'Google (Gemini)',
    keyLabel: 'Gemini API key',
    keyPlaceholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    keyHost: 'aistudio.google.com',
    models: [
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (recommended)' },
      { id: 'gemini-4-argon', label: 'Gemini 4 Argon (best)' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (cheapest)' },
    ],
    looksValid: (k) => k.length > 20,
  },
]

export const provider = (id: ProviderId) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]

/** An HTTP error from OpenAI or Gemini, mapped to a friendly message later. */
export class ProviderError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Zod schema → JSON Schema in the strict form OpenAI and Gemini accept. */
function jsonSchema(schema: z.ZodType): Record<string, unknown> {
  const raw = z.toJSONSchema(schema, { target: 'draft-7' }) as Record<string, unknown>
  const fix = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(fix)
    if (!node || typeof node !== 'object') return node
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(node)) {
      if (k === '$schema') continue
      out[k] = fix(v)
    }
    if (out.type === 'object' && out.properties) {
      out.additionalProperties = false
      out.required = Object.keys(out.properties as object)
    }
    if (out.type === 'integer') {
      delete out.minimum
      delete out.maximum
    }
    return out
  }
  return fix(raw) as Record<string, unknown>
}

function documentsAsText(m: Material, intro: string): { pdfs: { name: string; data: string }[]; text: string } {
  const pdfs: { name: string; data: string }[] = []
  const docs: string[] = []
  const topics: string[] = []
  for (const s of m.sources) {
    if (s.kind === 'pdf') pdfs.push({ name: s.name, data: s.data })
    else if (s.kind === 'text') docs.push(`<document title="${s.url ?? s.name}">\n${s.data}\n</document>`)
    else if (s.kind === 'topic') topics.push(s.name)
  }
  const head = topics.length
    ? `The learner wants to learn: ${topics.join('; ')}.` +
      (pdfs.length || docs.length ? ' Use the documents as the main source.' : ' There are no documents: teach it from your own knowledge.')
    : 'Teach from the documents.'
  return { pdfs, text: [...docs, head, intro].join('\n\n') }
}

export interface Turn {
  role: 'user' | 'assistant'
  text: string
}

export interface CallResult {
  text: string
  inputTokens: number
  cachedTokens: number
  outputTokens: number
}

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<Record<string, unknown>> {
  let res: Response
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
  } catch {
    throw new ProviderError(0, 'Could not reach the AI service. Check your internet connection.')
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const err = json.error as { message?: string } | undefined
    throw new ProviderError(res.status, err?.message ?? `Request failed (${res.status}).`)
  }
  return json
}

/** One structured request to OpenAI's Responses API. */
async function callOpenAI(
  apiKey: string,
  model: string,
  system: string,
  material: Material,
  intro: string,
  history: Turn[],
  instruction: string,
  schema: z.ZodType | null,
  webSearch = false,
): Promise<CallResult> {
  const { pdfs, text } = documentsAsText(material, intro)
  const input = [
    { role: 'system', content: system },
    {
      role: 'user',
      content: [
        ...pdfs.map((p) => ({ type: 'input_file', filename: p.name, file_data: `data:application/pdf;base64,${p.data}` })),
        { type: 'input_text', text },
      ],
    },
    ...history.map((t) => ({ role: t.role, content: t.text })),
    { role: 'user', content: instruction },
  ]
  const json = await post(
    'https://api.openai.com/v1/responses',
    { authorization: `Bearer ${apiKey}` },
    {
      model,
      input,
      ...(schema ? { text: { format: { type: 'json_schema', name: 'result', strict: true, schema: jsonSchema(schema) } } } : {}),
      ...(webSearch ? { tools: [{ type: 'web_search' }] } : {}),
    },
  )
  type Part = { type: string; text?: string; refusal?: string }
  const output = (json.output as { type: string; content?: Part[] }[] | undefined) ?? []
  const parts = output.filter((o) => o.type === 'message').flatMap((o) => o.content ?? [])
  if (parts.some((p) => p.type === 'refusal')) throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  if (json.status === 'incomplete') throw new Error('The answer was too long and got cut off. Try a narrower topic.')
  const usage = (json.usage ?? {}) as { input_tokens?: number; output_tokens?: number; input_tokens_details?: { cached_tokens?: number } }
  const cached = usage.input_tokens_details?.cached_tokens ?? 0
  return {
    text: parts.map((p) => p.text ?? '').join(''),
    inputTokens: (usage.input_tokens ?? 0) - cached,
    cachedTokens: cached,
    outputTokens: usage.output_tokens ?? 0,
  }
}

/** One structured request to the Gemini API. */
async function callGemini(
  apiKey: string,
  model: string,
  system: string,
  material: Material,
  intro: string,
  history: Turn[],
  instruction: string,
  schema: z.ZodType | null,
  urlContext = false,
): Promise<CallResult> {
  const { pdfs, text } = documentsAsText(material, intro)
  const contents = [
    { role: 'user', parts: [...pdfs.map((p) => ({ inline_data: { mime_type: 'application/pdf', data: p.data } })), { text }] },
    ...history.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
    { role: 'user', parts: [{ text: instruction }] },
  ]
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
  const base = {
    system_instruction: { parts: [{ text: system }] },
    contents,
    ...(urlContext ? { tools: [{ url_context: {} }] } : {}),
  }
  const js = schema ? jsonSchema(schema) : null
  let json: Record<string, unknown>
  try {
    json = await post(url, { 'x-goog-api-key': apiKey }, js ? { ...base, generationConfig: { responseMimeType: 'application/json', responseJsonSchema: js } } : base)
  } catch (e) {
    // Newer API versions name the JSON settings differently; try that form once.
    if (!(e instanceof ProviderError && e.status === 400 && /unknown name|cannot find field|invalid json payload/i.test(e.message)) || !js) throw e
    json = await post(url, { 'x-goog-api-key': apiKey }, { ...base, generationConfig: { responseFormat: { text: { mimeType: 'application/json', schema: js } } } })
  }
  type Candidate = { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }
  const cand = ((json.candidates as Candidate[] | undefined) ?? [])[0]
  const block = (json.promptFeedback as { blockReason?: string } | undefined)?.blockReason
  if (block || cand?.finishReason === 'SAFETY' || cand?.finishReason === 'PROHIBITED_CONTENT') {
    throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  }
  if (cand?.finishReason === 'MAX_TOKENS') throw new Error('The answer was too long and got cut off. Try a narrower topic.')
  const usage = (json.usageMetadata ?? {}) as { promptTokenCount?: number; candidatesTokenCount?: number; cachedContentTokenCount?: number; thoughtsTokenCount?: number }
  const cached = usage.cachedContentTokenCount ?? 0
  return {
    text: (cand?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join(''),
    inputTokens: (usage.promptTokenCount ?? 0) - cached,
    cachedTokens: cached,
    outputTokens: (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0),
  }
}

export interface OtherCall {
  provider: 'openai' | 'gemini'
  apiKey: string
  model: string
  system: string
  material: Material
  intro: string
  history: Turn[]
  instruction: string
  schema: z.ZodType | null
  /** Let the model open web pages (for reading links). */
  web?: boolean
}

export function callOther(c: OtherCall): Promise<CallResult> {
  return c.provider === 'openai'
    ? callOpenAI(c.apiKey, c.model, c.system, c.material, c.intro, c.history, c.instruction, c.schema, c.web)
    : callGemini(c.apiKey, c.model, c.system, c.material, c.intro, c.history, c.instruction, c.schema, c.web)
}

/** Checks a key by looking up the model. */
export async function testOtherKey(p: 'openai' | 'gemini', apiKey: string, model: string): Promise<void> {
  const url =
    p === 'openai'
      ? `https://api.openai.com/v1/models/${encodeURIComponent(model)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`
  const headers: Record<string, string> = p === 'openai' ? { authorization: `Bearer ${apiKey}` } : { 'x-goog-api-key': apiKey }
  let res: Response
  try {
    res = await fetch(url, { headers })
  } catch {
    throw new ProviderError(0, 'Could not reach the AI service. Check your internet connection.')
  }
  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
    throw new ProviderError(res.status, json.error?.message ?? `Key check failed (${res.status}).`)
  }
}
