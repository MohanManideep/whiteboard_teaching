import type { z } from 'zod/v4'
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
  /** Models that take over, in this order, when the chosen one is overloaded or out of free quota. */
  backups?: string[]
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
    // Free keys often get "overloaded" errors on the newest Flash; each model also has its own free quota.
    backups: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'],
    looksValid: (k) => k.length > 20,
  },
]

export const provider = (id: ProviderId) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]

/** An HTTP error from OpenAI or Gemini, mapped to a friendly message later. */
export class ProviderError extends Error {
  status: number
  /** The raw error body, for details such as which quota ran out. */
  detail: string
  constructor(status: number, message: string, detail = '') {
    super(message)
    this.status = status
    this.detail = detail
  }
}

/** Zod schema → JSON Schema in the strict form OpenAI and Gemini accept. */
async function jsonSchema(schema: z.ZodType): Promise<Record<string, unknown>> {
  const { toJSONSchema } = await import('zod/v4')
  const raw = toJSONSchema(schema, { target: 'draft-7' }) as Record<string, unknown>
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

/** What the AI is doing right now, shown on the loading screen. */
export type Activity =
  | { kind: 'waiting' }
  | { kind: 'thinking' }
  | { kind: 'writing'; chars: number }
  | { kind: 'retrying'; attempt: number; of: number }
  /** The chosen model is busy, so another one takes over. */
  | { kind: 'switching'; from: string; to: string }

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

const IDLE_MS = 180_000
const BUSY_RETRY_MS = [3000, 8000, 15000]
const NETWORK_MSG =
  'The connection to the AI service dropped. Check your internet, keep this page open while it works, and try again.'

/**
 * POSTs and reads a server-sent-event stream. Data keeps flowing while the AI writes,
 * so slow answers don't look like a dead connection on mobile networks.
 * Retries once if the connection fails before anything arrives.
 */
async function streamSSE(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  onEvent: (data: Record<string, unknown>, event: string) => void,
  onActivity?: (a: Activity) => void,
  retries: number[] = BUSY_RETRY_MS,
  /** Stops the request when the learner cancels. */
  signal?: AbortSignal,
): Promise<void> {
  const started = Date.now()
  let busyRetries = 0
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted()
    const controller = new AbortController()
    const stop = () => controller.abort()
    signal?.addEventListener('abort', stop)
    let idle = setTimeout(() => controller.abort(), IDLE_MS)
    const poke = () => {
      clearTimeout(idle)
      idle = setTimeout(() => controller.abort(), IDLE_MS)
    }
    let received = false
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      if (!res.ok) {
        const raw = await res.text().catch(() => '')
        let msg = `Request failed (${res.status}).`
        try {
          msg = (JSON.parse(raw) as { error?: { message?: string } }).error?.message ?? msg
        } catch {
          // Not JSON: keep the status.
        }
        // Overloaded or briefly unavailable: wait and try again a few times.
        const busy = res.status === 503 || res.status === 500 || res.status === 529 || (res.status === 429 && !/quota|billing/i.test(msg))
        if (busy && busyRetries < retries.length) {
          onActivity?.({ kind: 'retrying', attempt: busyRetries + 1, of: retries.length })
          await new Promise((r) => setTimeout(r, retries[busyRetries++]))
          attempt--
          continue
        }
        throw new ProviderError(res.status, msg, raw)
      }
      onActivity?.({ kind: 'waiting' })
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        received = true
        poke()
        buffer += value
        const chunks = buffer.split(/\r?\n\r?\n/)
        buffer = chunks.pop() ?? ''
        for (const chunk of chunks) {
          let event = 'message'
          const data: string[] = []
          for (const line of chunk.split(/\r?\n/)) {
            if (line.startsWith('event:')) event = line.slice(6).trim()
            else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
          }
          const text = data.join('\n')
          if (!text || text === '[DONE]') continue
          try {
            onEvent(JSON.parse(text), event)
          } catch (e) {
            if (!(e instanceof SyntaxError)) throw e
          }
        }
      }
      return
    } catch (e) {
      signal?.throwIfAborted()
      if (e instanceof ProviderError && e.status !== 0) throw e
      if (!(e instanceof TypeError || (e instanceof DOMException && e.name === 'AbortError'))) throw e
      if (attempt === 0 && !received) continue
      const secs = Math.round((Date.now() - started) / 1000)
      const why = e instanceof DOMException ? 'no reply from the AI for 3 minutes' : `${(e as Error).message}${received ? ', mid-answer' : ''}`
      throw new ProviderError(0, `${NETWORK_MSG} (Details: ${why}, after ${secs} s.)`)
    } finally {
      clearTimeout(idle)
      signal?.removeEventListener('abort', stop)
    }
  }
}

/** One structured request to OpenAI's Responses API, streamed. */
async function callOpenAI(c: OtherCall): Promise<CallResult> {
  const { pdfs, text } = documentsAsText(c.material, c.intro)
  const input = [
    { role: 'system', content: c.system },
    {
      role: 'user',
      content: [
        ...pdfs.map((p) => ({ type: 'input_file', filename: p.name, file_data: `data:application/pdf;base64,${p.data}` })),
        { type: 'input_text', text },
      ],
    },
    ...c.history.map((t) => ({ role: t.role, content: t.text })),
    { role: 'user', content: c.instruction },
  ]
  let out = ''
  let refused = false
  let final: Record<string, unknown> | null = null
  await streamSSE(
    'https://api.openai.com/v1/responses',
    { authorization: `Bearer ${c.apiKey}` },
    {
      model: c.model,
      input,
      stream: true,
      ...(c.schema ? { text: { format: { type: 'json_schema', name: 'result', strict: true, schema: await jsonSchema(c.schema) } } } : {}),
      ...(c.web ? { tools: [{ type: 'web_search' }] } : {}),
    },
    (data) => {
      const type = data.type as string
      if (type === 'response.output_text.delta') {
        out += data.delta as string
        c.onText?.(out)
        c.onActivity?.({ kind: 'writing', chars: out.length })
      } else if (type.startsWith('response.reasoning')) c.onActivity?.({ kind: 'thinking' })
      else if (type === 'response.refusal.delta' || type === 'response.refusal.done') refused = true
      else if (type === 'response.completed' || type === 'response.incomplete' || type === 'response.failed') final = data.response as Record<string, unknown>
      else if (type === 'error') throw new ProviderError(400, (data.message as string) ?? 'The AI service returned an error.')
    },
    c.onActivity,
    undefined,
    c.signal,
  )
  if (refused) throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  const done = (final ?? {}) as { status?: string; error?: { message?: string }; usage?: { input_tokens?: number; output_tokens?: number; input_tokens_details?: { cached_tokens?: number } } }
  if (done.status === 'incomplete') throw new Error('The answer was too long and got cut off. Try a narrower topic.')
  if (done.status === 'failed') throw new ProviderError(500, done.error?.message ?? 'The AI service failed to answer.')
  const cached = done.usage?.input_tokens_details?.cached_tokens ?? 0
  return { text: out, inputTokens: (done.usage?.input_tokens ?? 0) - cached, cachedTokens: cached, outputTokens: done.usage?.output_tokens ?? 0 }
}

/** Gemini models that recently said they were overloaded or out of quota, and until when to try others first. */
const resting = new Map<string, number>()

/** Overloaded, rate-limited or out of quota: another model may still answer. */
function tryAnother(e: unknown): e is ProviderError {
  return e instanceof ProviderError && (e.status >= 500 || e.status === 429)
}

const shortName = (id: string) => provider('gemini').models.find((m) => m.id === id)?.label.replace(/\s*\(.*\)$/, '') ?? id

/**
 * One structured request to Gemini. When the chosen model is overloaded or out of free quota,
 * the backup models take over, and a busy model is skipped for a few minutes.
 */
async function callGemini(c: OtherCall): Promise<CallResult> {
  const all = [c.model, ...(provider('gemini').backups ?? []).filter((m) => m !== c.model)]
  const now = Date.now()
  const order = [...all.filter((m) => (resting.get(m) ?? 0) <= now), ...all.filter((m) => (resting.get(m) ?? 0) > now)]
  let first: unknown = null
  for (let i = 0; i < order.length; i++) {
    const model = order[i]
    const last = i === order.length - 1
    try {
      if (model !== c.model) c.onActivity?.({ kind: 'switching', from: shortName(c.model), to: shortName(model) })
      // With another model to try, one quick retry is enough before moving on.
      return await callGeminiModel(c, model, last ? BUSY_RETRY_MS : [2000])
    } catch (e) {
      const backup = model !== c.model
      if (!tryAnother(e) && !(backup && e instanceof ProviderError && e.status !== 0)) throw e
      first ??= e
      if (tryAnother(e)) {
        const daily = e.status === 429 && /PerDay/i.test(e.detail)
        resting.set(model, Date.now() + (daily ? 6 * 3600_000 : e.status === 429 ? 60_000 : 3 * 60_000))
      }
      if (last) throw first
    }
  }
  throw first
}

async function callGeminiModel(c: OtherCall, model: string, retries: number[]): Promise<CallResult> {
  const { pdfs, text } = documentsAsText(c.material, c.intro)
  const contents = [
    { role: 'user', parts: [...pdfs.map((p) => ({ inline_data: { mime_type: 'application/pdf', data: p.data } })), { text }] },
    ...c.history.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.text }] })),
    { role: 'user', parts: [{ text: c.instruction }] },
  ]
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`
  const known = provider('gemini').models.some((m) => m.id === model)
  const generationConfig = {
    ...(c.schema ? { responseMimeType: 'application/json', responseJsonSchema: await jsonSchema(c.schema) } : {}),
    // Light thinking keeps answers quick; custom model IDs may not support this setting.
    // includeThoughts streams short thought summaries, so the connection never sits silent.
    ...(known ? { thinkingConfig: { thinkingLevel: c.effort ?? 'low', includeThoughts: true } } : {}),
  }
  const body = {
    system_instruction: { parts: [{ text: c.system }] },
    contents,
    ...(c.web ? { tools: [{ url_context: {} }] } : {}),
    generationConfig,
  }
  type Candidate = { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }
  let out = ''
  let finish = ''
  let blocked = false
  let usage: { promptTokenCount?: number; candidatesTokenCount?: number; cachedContentTokenCount?: number; thoughtsTokenCount?: number } = {}
  await streamSSE(url, { 'x-goog-api-key': c.apiKey }, body, (data) => {
    if ((data.promptFeedback as { blockReason?: string } | undefined)?.blockReason) blocked = true
    const cand = ((data.candidates as Candidate[] | undefined) ?? [])[0]
    const parts = cand?.content?.parts ?? []
    if (parts.some((p) => p.thought)) c.onActivity?.({ kind: 'thinking' })
    const piece = parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('')
    if (piece) {
      out += piece
      c.onText?.(out)
      c.onActivity?.({ kind: 'writing', chars: out.length })
    }
    if (cand?.finishReason) finish = cand.finishReason
    if (data.usageMetadata) usage = data.usageMetadata as typeof usage
  }, c.onActivity, retries, c.signal)
  if (blocked || finish === 'SAFETY' || finish === 'PROHIBITED_CONTENT') {
    throw new Error('The AI declined this request. Try a different topic or rephrase your question.')
  }
  if (finish === 'MAX_TOKENS') throw new Error('The answer was too long and got cut off. Try a narrower topic.')
  const cached = usage.cachedContentTokenCount ?? 0
  return {
    text: out,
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
  /** Called with the full text so far, as it streams in. */
  onText?: (text: string) => void
  onActivity?: (a: Activity) => void
  signal?: AbortSignal
  /** How hard the model thinks (Gemini). Lessons use medium, everything else low. */
  effort?: 'low' | 'medium'
}

export function callOther(c: OtherCall): Promise<CallResult> {
  return c.provider === 'openai' ? callOpenAI(c) : callGemini(c)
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
