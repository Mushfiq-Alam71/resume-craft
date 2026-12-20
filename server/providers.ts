export type ProviderId = 'openai' | 'gemini' | 'anthropic' | 'ollama'

export type ProviderSettings = {
  provider: ProviderId
  baseUrl: string
  apiKey: string
  model: string
}

export type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image'; mimeType: string; data: string }

export type Prompt = {
  system: string
  user: ContentPart[]
  /** Ask OpenAI-compatible providers to reply with a strict JSON object. */
  json?: boolean
}

export class ProviderError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function trimBase(baseUrl: string) {
  return baseUrl.replace(/\/+$/, '')
}

const TIMEOUT_MS = 120_000

async function postJson(url: string, body: unknown, headers: Record<string, string>) {
  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error'
    throw new ProviderError(502, `Could not reach the AI provider: ${message}`)
  }

  if (!response.ok) {
    const raw = await response.text()
    let detail = raw.slice(0, 600)
    try {
      const parsed = JSON.parse(raw) as { error?: { message?: string } | string }
      if (typeof parsed.error === 'string') detail = parsed.error
      else if (parsed.error?.message) detail = parsed.error.message
    } catch {
      /* keep raw text */
    }
    throw new ProviderError(response.status, `${response.status} ${response.statusText}: ${detail}`)
  }

  return (await response.json()) as Record<string, unknown>
}

/* -------------------------------------------------------------------------- */
/*  OpenAI compatible (OpenAI, OpenRouter, Groq, DeepSeek, Ollama, LM Studio)  */
/* -------------------------------------------------------------------------- */

async function openAiCompatible(settings: ProviderSettings, prompt: Prompt) {
  const url = `${trimBase(settings.baseUrl)}/chat/completions`
  const userContent = prompt.user.map((part) =>
    part.type === 'text'
      ? { type: 'text', text: part.text }
      : { type: 'image_url', image_url: { url: `data:${part.mimeType};base64,${part.data}` } },
  )

  const body: Record<string, unknown> = {
    model: settings.model,
    temperature: 0.15,
    messages: [
      { role: 'system', content: prompt.system },
      { role: 'user', content: userContent },
    ],
  }
  if (settings.provider !== 'ollama' && prompt.json) {
    // OpenAI-compatible APIs reject json_object unless the word "json" appears somewhere in the messages.
    const mentionsJson =
      /json/i.test(prompt.system) ||
      prompt.user.some((part) => part.type === 'text' && /json/i.test(part.text))
    if (!mentionsJson) {
      body.messages = [
        { role: 'system', content: `${prompt.system}\n\nRespond with valid JSON only.` },
        { role: 'user', content: userContent },
      ]
    }
    body.response_format = { type: 'json_object' }
  }

  const data = await postJson(url, body, {
    authorization: `Bearer ${settings.apiKey || 'ollama'}`,
  })
  const choices = data.choices as Array<{ message?: { content?: string } }> | undefined
  const text = choices?.[0]?.message?.content
  if (!text) throw new ProviderError(502, 'The provider returned an empty response.')
  return text
}

/* -------------------------------------------------------------------------- */
/*  Google Gemini                                                              */
/* -------------------------------------------------------------------------- */

async function gemini(settings: ProviderSettings, prompt: Prompt) {
  const url = `${trimBase(settings.baseUrl)}/models/${encodeURIComponent(settings.model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`
  const parts = prompt.user.map((part) =>
    part.type === 'text'
      ? { text: part.text }
      : { inlineData: { mimeType: part.mimeType, data: part.data } },
  )

  const data = await postJson(
    url,
    {
      systemInstruction: { parts: [{ text: prompt.system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.15, responseMimeType: 'application/json' },
    },
    {},
  )

  const candidates = data.candidates as
    | Array<{ content?: { parts?: Array<{ text?: string }> } }>
    | undefined
  const text = candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? ''
  if (!text) throw new ProviderError(502, 'Gemini returned an empty response.')
  return text
}

/* -------------------------------------------------------------------------- */
/*  Anthropic                                                                  */
/* -------------------------------------------------------------------------- */

async function anthropic(settings: ProviderSettings, prompt: Prompt) {
  const url = `${trimBase(settings.baseUrl)}/messages`
  const content = prompt.user.map((part) =>
    part.type === 'text'
      ? { type: 'text', text: part.text }
      : { type: 'image', source: { type: 'base64', media_type: part.mimeType, data: part.data } },
  )

  const data = await postJson(
    url,
    {
      model: settings.model,
      max_tokens: 8000,
      temperature: 0.15,
      system: prompt.system,
      messages: [{ role: 'user', content }],
    },
    {
      'x-api-key': settings.apiKey,
      'anthropic-version': '2023-06-01',
    },
  )

  const blocks = data.content as Array<{ type: string; text?: string }> | undefined
  const text = blocks?.filter((block) => block.type === 'text').map((block) => block.text ?? '').join('') ?? ''
  if (!text) throw new ProviderError(502, 'Anthropic returned an empty response.')
  return text
}

/* -------------------------------------------------------------------------- */

export async function runPrompt(settings: ProviderSettings, prompt: Prompt): Promise<string> {
  if (!settings.model) throw new ProviderError(400, 'No model configured.')
  if (settings.provider !== 'ollama' && !settings.apiKey) {
    throw new ProviderError(400, 'No API key configured. Add one in Settings.')
  }
  switch (settings.provider) {
    case 'gemini':
      return gemini(settings, prompt)
    case 'anthropic':
      return anthropic(settings, prompt)
    case 'openai':
    case 'ollama':
    default:
      return openAiCompatible(settings, prompt)
  }
}

/** Models like to wrap JSON in prose or fences. Dig it out. */
export function parseJsonLoose(raw: string): unknown {
  const text = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
  try {
    return JSON.parse(text)
  } catch {
    /* fall through */
  }
  const start = text.search(/[[{]/)
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'))
  if (start >= 0 && end > start) {
    const slice = text.slice(start, end + 1)
    try {
      return JSON.parse(slice)
    } catch {
      /* fall through */
    }
  }
  throw new ProviderError(422, 'The AI response was not valid JSON. Try again or pick a stronger model.')
}
