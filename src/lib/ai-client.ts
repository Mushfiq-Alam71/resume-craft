import { parseResume, type Resume } from './schema'
import type { AiSettings } from './app-store'

type ApiError = { error?: string }

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the local API. Is `bun run dev` running both processes?')
  }
  const data = (await response.json().catch(() => ({}))) as T & ApiError
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status}).`)
  }
  return data
}

function settingsPayload(ai: AiSettings, kind: 'text' | 'vision' = 'text') {
  return {
    provider: ai.provider,
    baseUrl: ai.baseUrl,
    apiKey: ai.apiKey,
    model: kind === 'vision' && ai.visionModel ? ai.visionModel : ai.model,
  }
}

export async function extractResumeWithAi(text: string, ai: AiSettings): Promise<Resume> {
  const data = await post<{ resume: unknown }>('/api/ai/extract', {
    text,
    settings: settingsPayload(ai),
  })
  return parseResume(data.resume)
}

export type GeneratedTemplate = {
  name: string
  html: string
  css: string
  hasSidebar: boolean
}

export type TemplateImage = {
  /** Base64 payload without the data: prefix. */
  data: string
  mimeType: string
}

export async function generateTemplateWithAi(
  ai: AiSettings,
  input: {
    /** Screenshot(s) or PDF page renders, in order. */
    images?: TemplateImage[]
    instructions?: string
    previous?: { html: string; css: string }
  },
): Promise<GeneratedTemplate> {
  const data = await post<{ template: GeneratedTemplate }>('/api/ai/template', {
    settings: settingsPayload(ai, input.images?.length ? 'vision' : 'text'),
    images: input.images,
    instructions: input.instructions,
    previous: input.previous,
  })
  return data.template
}

export async function testAiConnection(ai: AiSettings): Promise<{ ok: boolean; ms: number; reply: string }> {
  return post('/api/ai/test', { settings: settingsPayload(ai) })
}
