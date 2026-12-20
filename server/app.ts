import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { bodyLimit } from 'hono/body-limit'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseResume } from '../src/lib/schema'
import { EXTRACT_SYSTEM, TEMPLATE_SYSTEM } from './prompts'
import { ProviderError, parseJsonLoose, runPrompt, type ProviderSettings } from './providers'

const MAX_TEXT = 200_000

const app = new Hono()

app.use('/api/*', cors())

app.onError((error, c) => {
  if (error instanceof ProviderError) {
    return c.json({ error: error.message }, error.status as 400)
  }
  console.error('[api]', error)
  return c.json({ error: 'Unexpected server error.' }, 500)
})

function readSettings(value: unknown): ProviderSettings {
  const input = (value ?? {}) as Record<string, unknown>
  const provider = input.provider
  if (provider !== 'openai' && provider !== 'gemini' && provider !== 'anthropic' && provider !== 'ollama') {
    throw new ProviderError(400, 'Unknown AI provider.')
  }
  const baseUrl = String(input.baseUrl ?? '').trim()
  if (!/^https?:\/\//i.test(baseUrl)) throw new ProviderError(400, 'Provider base URL is invalid.')
  const model = String(input.model ?? '').trim()
  if (!model) throw new ProviderError(400, 'Choose a model in Settings.')
  return {
    provider,
    baseUrl,
    apiKey: String(input.apiKey ?? '').trim(),
    model,
  }
}

const IMAGE_MIME = /^image\/(png|jpe?g|webp|gif)$/i
const MAX_IMAGES = 6

/**
 * Accepts the new `images` array as well as the older single `image` field.
 * Screenshots arrive as one image; PDFs arrive as one image per rendered page.
 */
function readImages(body: {
  image?: { data?: string; mimeType?: string }
  images?: Array<{ data?: string; mimeType?: string }>
}) {
  const candidates = Array.isArray(body.images) && body.images.length ? body.images : body.image ? [body.image] : []
  if (candidates.length > MAX_IMAGES) {
    throw new ProviderError(400, `Attach at most ${MAX_IMAGES} pages at a time.`)
  }
  return candidates
    .filter((candidate): candidate is { data: string; mimeType?: string } => Boolean(candidate?.data))
    .map((candidate) => {
      const mimeType = String(candidate.mimeType ?? 'image/png')
      if (!IMAGE_MIME.test(mimeType)) {
        throw new ProviderError(400, 'Upload a PNG, JPEG or WebP image, or a PDF.')
      }
      return { mimeType, data: candidate.data }
    })
}

app.get('/api/health', (c) => c.json({ ok: true, service: 'resumecraft', time: new Date().toISOString() }))

/* -------------------------------------------------------------------------- */
/*  Exact-A4 PDF export                                                        */
/* -------------------------------------------------------------------------- */
// Browsers cannot be told to change the print dialog's paper size, and on an
// en-US machine that default is US Letter — which centres the A4 resume and
// leaves white bars down both sides. Rendering the resume with a local headless
// browser lets us pass the exact page box instead of relying on the dialog.

const BROWSER_CANDIDATES = [
  process.env.RC_BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
].filter((value): value is string => Boolean(value))

function findBrowser(): string | undefined {
  return BROWSER_CANDIDATES.find((candidate) => {
    try {
      return existsSync(candidate)
    } catch {
      return false
    }
  })
}

function runBrowser(bin: string, args: string[], timeoutMs = 40_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: 'ignore' })
    const timer = setTimeout(() => {
      child.kill()
      reject(new Error('PDF render timed out'))
    }, timeoutMs)
    child.on('error', (error) => {
      clearTimeout(timer)
      reject(error)
    })
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else reject(new Error(`PDF renderer exited with code ${code}`))
    })
  })
}

function safeFilename(value: unknown): string {
  const base = String(value ?? 'resume')
    .replace(/\.pdf$/i, '')
    .replace(/[^\w .-]+/g, '')
    .trim()
  return (base || 'resume').slice(0, 80)
}

app.post(
  '/api/pdf',
  bodyLimit({
    maxSize: 12 * 1024 * 1024,
    onError: (c) => c.json({ error: 'That resume is too large to export.' }, 413),
  }),
  async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as {
      html?: unknown
      baseHref?: unknown
      filename?: unknown
    }
    const html = typeof body.html === 'string' ? body.html : ''
    if (!html.includes('class="page"') || html.length > 8_000_000) {
      throw new ProviderError(400, 'Nothing to export.')
    }
    const bin = findBrowser()
    if (!bin) {
      // No local Chromium: let the client fall back to the browser print dialog.
      return c.json({ error: 'PDF export needs Chrome or Edge installed on this computer.' }, 501)
    }

    const fallbackOrigin = new URL(c.req.url).origin
    const baseHref = typeof body.baseHref === 'string' && /^https?:\/\//.test(body.baseHref) ? body.baseHref : fallbackOrigin
    const filename = safeFilename(body.filename)

    const dir = await mkdtemp(join(tmpdir(), 'rc-pdf-'))
    const htmlPath = join(dir, 'resume.html')
    const pdfPath = join(dir, 'resume.pdf')
    try {
      // Root-relative font stylesheets (`/assets/…`) need a base so the headless
      // renderer loads them from the running app instead of `file://`.
      const withBase = /<head[^>]*>/i.test(html)
        ? html.replace(/<head([^>]*)>/i, (match) => `${match}<base href="${baseHref.replace(/"/g, '&quot;')}/" />`)
        : html
      await writeFile(htmlPath, withBase, 'utf8')

      await runBrowser(bin, [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-pdf-header-footer',
        '--virtual-time-budget=8000',
        `--user-data-dir=${join(dir, 'profile')}`,
        `--print-to-pdf=${pdfPath}`,
        pathToFileURL(htmlPath).href,
      ])

      const pdf = await readFile(pdfPath)
      return new Response(pdf, {
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': `attachment; filename="${filename}.pdf"`,
          'cache-control': 'no-store',
        },
      })
    } catch (error) {
      console.error('[api/pdf]', error)
      return c.json({ error: 'Could not render the PDF on this machine.' }, 500)
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => {})
    }
  },
)

app.post('/api/ai/test', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { settings?: unknown }
  const settings = readSettings(body.settings)
  const started = Date.now()
  const reply = await runPrompt(settings, {
    system: 'You are a connectivity check. Reply with the word READY and nothing else.',
    user: [{ type: 'text', text: 'Reply READY.' }],
  })
  return c.json({ ok: true, ms: Date.now() - started, reply: reply.slice(0, 200) })
})

app.post(
  '/api/ai/extract',
  bodyLimit({
    maxSize: 2 * 1024 * 1024,
    onError: (c) => c.json({ error: 'That resume text is too large.' }, 413),
  }),
  async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as { text?: string; settings?: unknown }
    const text = String(body.text ?? '').trim()
    if (text.length < 40) throw new ProviderError(400, 'Not enough text to parse. Paste or upload the resume first.')
    if (text.length > MAX_TEXT) throw new ProviderError(413, 'Resume text is too long.')

    const settings = readSettings(body.settings)
    const raw = await runPrompt(settings, {
      system: EXTRACT_SYSTEM,
      user: [{ type: 'text', text: `Extract this resume:\n\n---\n${text}\n---` }],
      json: true,
    })

    let parsed: unknown
    try {
      parsed = parseJsonLoose(raw)
    } catch (error) {
      throw new ProviderError(422, error instanceof Error ? error.message : 'Could not parse AI output.')
    }

    const resume = parseResume(parsed)
    const filled = {
      experience: resume.experience.length,
      education: resume.education.length,
      skills: resume.skills.length,
      projects: resume.projects.length,
    }
    if (!filled.experience && !filled.education && !resume.basics.fullName) {
      throw new ProviderError(422, 'The model could not make sense of that document. Try pasting the text instead.')
    }
    return c.json({ resume })
  },
)

app.post(
  '/api/ai/template',
  bodyLimit({
    maxSize: 24 * 1024 * 1024,
    onError: (c) => c.json({ error: 'That upload is too large. Keep it under 20 MB.' }, 413),
  }),
  async (c) => {
    const body = (await c.req.json().catch(() => ({}))) as {
      settings?: unknown
      instructions?: string
      image?: { data?: string; mimeType?: string }
      images?: Array<{ data?: string; mimeType?: string }>
      previous?: { html?: string; css?: string }
    }
    const settings = readSettings(body.settings)
    const instructions = String(body.instructions ?? '').slice(0, 4000)

    const images = readImages(body)

    const parts: Parameters<typeof runPrompt>[1]['user'] = []
    if (images.length) {
      for (const image of images) {
        parts.push({ type: 'image', mimeType: image.mimeType, data: image.data })
      }
      parts.push({
        type: 'text',
        text: `Recreate the attached resume design${
          images.length > 1 ? ` (${images.length} pages, in reading order)` : ''
        } as a template.${instructions ? `\n\nExtra instructions: ${instructions}` : ''}`,
      })
    } else if (body.previous?.html) {
      parts.push({
        type: 'text',
        text: `Refine this existing template.\n\nHTML:\n${String(body.previous.html).slice(0, 24_000)}\n\nCSS:\n${String(
          body.previous.css ?? '',
        ).slice(0, 24_000)}\n\nChanges requested: ${instructions || 'Improve the typography and spacing.'}`,
      })
    } else if (instructions) {
      parts.push({
        type: 'text',
        text: `Design a resume template from this brief. No screenshot is attached, so use your own judgement and keep it professional and print-safe.\n\nBrief: ${instructions}`,
      })
    } else {
      throw new ProviderError(400, 'Attach a screenshot or PDF, or send an existing template to refine.')
    }

    const raw = await runPrompt(settings, { system: TEMPLATE_SYSTEM, user: parts, json: true })
    let parsed: unknown
    try {
      parsed = parseJsonLoose(raw)
    } catch (error) {
      throw new ProviderError(422, error instanceof Error ? error.message : 'Could not parse AI output.')
    }

    const result = parsed as { name?: unknown; html?: unknown; css?: unknown }
    const html = String(result.html ?? '')
    const css = String(result.css ?? '')
    if (!html.includes('{{main}}') && !html.includes('{{sidebar}}')) {
      throw new ProviderError(422, 'The generated template is missing its content placeholders. Try again.')
    }
    if (html.length > 40_000 || css.length > 80_000) {
      throw new ProviderError(422, 'The generated template was unexpectedly large. Try again.')
    }
    return c.json({
      template: {
        name: String(result.name ?? 'Custom template').slice(0, 80),
        html,
        css,
        hasSidebar: html.includes('{{sidebar}}'),
      },
    })
  },
)

export { app }
