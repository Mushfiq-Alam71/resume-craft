import { existsSync } from 'node:fs'
import type { Browser } from 'puppeteer-core'
import { fitDocumentToPage } from '../src/lib/autofit'

/**
 * Server-side PDF rendering.
 *
 * Two browser sources, one code path:
 *   1. A locally installed Chrome/Edge (desktop self-hosting, `bun run dev`).
 *   2. The Chromium binary bundled by `@sparticuz/chromium` for serverless
 *      hosts such as Vercel, where no system browser exists.
 *
 * Either way we print the exact same HTML/CSS the preview shows, with a fixed
 * A4 page box, so the download is a real vector-text PDF — never a screenshot
 * and never a print dialog.
 */

export type PdfRendererKind = 'local' | 'serverless'

export type RenderedPdf = {
  pdf: Uint8Array
  renderer: PdfRendererKind
}

export type PdfOptions = {
  /** Re-run the "fit to one page" search before printing. Default `true`. */
  applyAutoFit?: boolean
  timeoutMs?: number
}

/** Thrown when the host has neither a local browser nor the bundled Chromium. */
export class PdfUnavailableError extends Error {
  constructor(message = 'PDF rendering needs a browser. Install Chrome or Edge, or run on a host with the bundled Chromium.') {
    super(message)
    this.name = 'PdfUnavailableError'
  }
}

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

function findLocalBrowser(): string | undefined {
  return BROWSER_CANDIDATES.find((candidate) => {
    try {
      return existsSync(candidate)
    } catch {
      return false
    }
  })
}

type BrowserPlan = { kind: PdfRendererKind; executablePath: string }

let planPromise: Promise<BrowserPlan | null> | undefined

/**
 * Resolves a browser once per process. On serverless hosts the bundled
 * Chromium is decompressed to /tmp on first use, which is why the result is
 * cached: later requests reuse the extracted binary.
 */
async function resolveBrowser(): Promise<BrowserPlan | null> {
  if (!planPromise) {
    planPromise = detectBrowser().catch((error) => {
      console.error('[pdf] browser detection failed:', error instanceof Error ? error.message : error)
      return null
    })
  }
  const plan = await planPromise
  // Allow a later request to retry after a transient extraction failure.
  if (!plan) planPromise = undefined
  return plan
}

async function detectBrowser(): Promise<BrowserPlan | null> {
  const local = findLocalBrowser()
  if (local) return { kind: 'local', executablePath: local }

  // `@sparticuz/chromium` ships Linux x64 binaries only. Trying it on Windows
  // or macOS would just fail, so skip the extraction entirely there.
  if (process.platform !== 'linux') return null

  try {
    const { default: chromium } = await import('@sparticuz/chromium')
    const executablePath = await chromium.executablePath()
    if (executablePath) return { kind: 'serverless', executablePath }
  } catch (error) {
    console.warn('[pdf] bundled Chromium is unavailable:', error instanceof Error ? error.message : error)
  }
  return null
}

/** Cheap capability probe for `/api/health` — does not launch or extract anything. */
export async function pdfCapabilities(): Promise<{ available: boolean; renderer: PdfRendererKind | null }> {
  const local = findLocalBrowser()
  if (local) return { available: true, renderer: 'local' }
  if (process.platform !== 'linux') return { available: false, renderer: null }
  try {
    await import('@sparticuz/chromium')
    return { available: true, renderer: 'serverless' }
  } catch {
    return { available: false, renderer: null }
  }
}

async function launchBrowser(plan: BrowserPlan): Promise<Browser> {
  const puppeteer = (await import('puppeteer-core')).default
  if (plan.kind === 'serverless') {
    const { default: chromium } = await import('@sparticuz/chromium')
    return puppeteer.launch({
      args: chromium.args,
      defaultViewport: { width: 1280, height: 1600 },
      executablePath: plan.executablePath,
      // The bundled build is a headless-shell Chromium.
      headless: 'shell',
    })
  }
  return puppeteer.launch({
    executablePath: plan.executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  })
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), timeoutMs)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

/** Prints a complete resume document (already including its `<style>` tags). */
export async function renderPdf(html: string, options: PdfOptions = {}): Promise<RenderedPdf> {
  const plan = await resolveBrowser()
  if (!plan) throw new PdfUnavailableError()

  let browser: Browser | undefined
  const work = (async () => {
    browser = await launchBrowser(plan)
    const page = await browser.newPage()
    page.setDefaultTimeout(30_000)
    // `load` is enough: we wait for fonts and images explicitly below, which is
    // more reliable than `networkidle0` when a template has no network at all.
    await page.setContent(html, { waitUntil: 'load', timeout: 30_000 })
    await page.evaluate(async () => {
      try {
        await document.fonts?.ready
      } catch {
        /* fonts are optional */
      }
      const pending = Array.from(document.images).filter((image) => !image.complete)
      await Promise.all(
        pending.map(
          (image) =>
            new Promise<void>((resolve) => {
              image.addEventListener('load', () => resolve(), { once: true })
              image.addEventListener('error', () => resolve(), { once: true })
            }),
        ),
      )
    })
    if (options.applyAutoFit !== false) {
      await page.evaluate(fitDocumentToPage)
    }
    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    })
    return pdf
  })()

  // If the timeout wins the race, the abandoned render must not surface as an
  // unhandled rejection while the browser is being torn down.
  work.catch(() => {})

  try {
    const pdf = await withTimeout(work, options.timeoutMs ?? 45_000, 'PDF rendering timed out.')
    return { pdf: new Uint8Array(pdf), renderer: plan.kind }
  } finally {
    if (browser) {
      // Never let a wedged browser teardown hold the whole function open.
      await withTimeout(browser.close(), 5_000, 'Browser close timed out.').catch(() => {})
    }
  }
}

/** Keeps a filename safe for a `Content-Disposition` header. */
export function safeFilename(value: unknown): string {
  const base = String(value ?? 'resume')
    .replace(/\.pdf$/i, '')
    .replace(/[^\w .-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return (base || 'resume').slice(0, 80)
}

export function contentDisposition(filename: string): string {
  const ascii = safeFilename(filename)
  const encoded = encodeURIComponent(`${String(filename ?? 'resume').replace(/\.pdf$/i, '') || 'resume'}.pdf`)
  return `attachment; filename="${ascii}.pdf"; filename*=UTF-8''${encoded}`
}
