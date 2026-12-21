import { buildResumeDocument, resumeDocumentTitle } from '../src/lib/render'
import { applyTemplate } from '../src/lib/apply-template'
import { parseResume, SECTION_IDS, ThemeSchema, type Resume, type SectionId } from '../src/lib/schema'
import type { ResumeTemplate } from '../src/templates/types'
import { builtInTemplates, findTemplate } from '../src/templates'
import { safeFilename } from './pdf'

/**
 * Turns loose resume JSON (a backup wrapper, `{ resume }`, or a bare resume
 * object) into the print-ready HTML document the renderer consumes. Shared by
 * `POST /api/render` so an agent needs no UI and no browser of its own.
 */

export class RenderInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RenderInputError'
  }
}

export type RenderDocument = {
  html: string
  filename: string
  templateId: string
  templateName: string
}

const MAX_TEMPLATE_HTML = 60_000
const MAX_TEMPLATE_CSS = 120_000
const SECTION_ID_SET = new Set<string>(SECTION_IDS)

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function readCustomTemplate(value: unknown): ResumeTemplate | null {
  if (value === undefined || value === null) return null
  if (!isRecord(value)) throw new RenderInputError('`template` must be an object with `html` and `css` strings.')

  const html = typeof value.html === 'string' ? value.html : ''
  const css = typeof value.css === 'string' ? value.css : ''
  if (!html.trim() || !css.trim()) {
    throw new RenderInputError('A custom template needs non-empty `html` and `css` strings.')
  }
  if (!/\{\{\s*(main|sidebar)\s*\}\}/.test(html)) {
    throw new RenderInputError('The custom template is missing its `{{main}}` or `{{sidebar}}` placeholder.')
  }
  if (html.length > MAX_TEMPLATE_HTML || css.length > MAX_TEMPLATE_CSS) {
    throw new RenderInputError('That custom template is too large.')
  }

  const sectionLabels: Partial<Record<SectionId, string>> = {}
  if (isRecord(value.sectionLabels)) {
    for (const [key, label] of Object.entries(value.sectionLabels)) {
      if (SECTION_ID_SET.has(key) && typeof label === 'string' && label.trim()) {
        sectionLabels[key as SectionId] = label.trim()
      }
    }
  }

  return {
    id: typeof value.id === 'string' && value.id.trim() ? value.id.trim().slice(0, 80) : 'custom_api',
    name: typeof value.name === 'string' && value.name.trim() ? value.name.trim().slice(0, 80) : 'Custom template',
    blurb: '',
    builtIn: false,
    hasSidebar: /\{\{\s*sidebar\s*\}\}/.test(html),
    supportsPhoto: value.supportsPhoto === true,
    shortSocialLinks: value.shortSocialLinks === true,
    html,
    css,
    sectionLabels: Object.keys(sectionLabels).length ? sectionLabels : undefined,
  }
}

/** Picks a sensible download name without inventing one. */
export function readFilename(value: unknown, resume: Resume): string {
  const override = typeof value === 'string' ? value.trim() : ''
  return safeFilename(override || resumeDocumentTitle(resume))
}

/**
 * Accepts:
 *   { resume: {...}, templateId?, template?, theme?, filename? }
 *   { app: "resumecraft", version: 1, resume: {...} }
 *   { basics: {...}, experience: [...], ... }            (bare resume)
 */
export function readRenderRequest(body: unknown): RenderDocument {
  if (!isRecord(body)) {
    throw new RenderInputError('Send a JSON body containing a resume object.')
  }

  const source = isRecord(body.resume) ? body.resume : isRecord(body.basics) ? body : null
  if (!source) {
    throw new RenderInputError('No resume found. Send `{ "resume": { "basics": { ... } } }` or the resume object itself.')
  }

  const resume = parseResume(source)
  const templateId = typeof body.templateId === 'string' ? body.templateId.trim() : ''
  const requestedId = templateId || resume.meta.templateId
  const backupTemplates = Array.isArray(body.templates) ? body.templates : []
  const template =
    readCustomTemplate(body.template) ??
    builtInTemplates.find((item) => item.id === requestedId) ??
    // A full backup may carry the custom template its resume points at.
    readCustomTemplate(
      backupTemplates.find((item) => isRecord(item) && item.id === requestedId),
    ) ??
    findTemplate(builtInTemplates, requestedId)

  const sourceMeta = isRecord(source.meta) ? source.meta : null
  const requestedTheme = isRecord(body.theme) ? body.theme : null
  const hasTheme = requestedTheme !== null || Boolean(sourceMeta && isRecord(sourceMeta.theme))

  if (hasTheme) {
    // The caller chose colours/sizes: keep them and only adopt the template id.
    resume.meta.templateId = template.id
  } else {
    // No styling at all: start from the template's own defaults so the result
    // looks like the template instead of a generic Inter document.
    applyTemplate(resume, template)
  }

  if (requestedTheme) {
    const parsed = ThemeSchema.partial().safeParse(requestedTheme)
    if (!parsed.success) {
      throw new RenderInputError('Theme values are out of range. fontSize 8.5–13, lineHeight 1.2–1.8, margin 6–24 mm.')
    }
    Object.assign(resume.meta.theme, parsed.data)
  }

  const html = buildResumeDocument({
    resume,
    templateHtml: template.html,
    templateCss: template.css,
    // The API renders on a host that has no hashed font assets. Templates fall
    // back to the system font stack; use the app's own export for the bundled
    // webfonts.
    fontHrefs: [],
    sectionLabels: template.sectionLabels,
    supportsPhoto: template.supportsPhoto,
    shortSocialLinks: template.shortSocialLinks,
  })

  return {
    html,
    filename: readFilename(body.filename, resume),
    templateId: template.id,
    templateName: template.name,
  }
}
