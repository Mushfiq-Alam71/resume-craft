import type { Resume, SectionId, Theme } from './schema'
import { SECTION_LABELS } from './schema'
import { isPhotoDataUrl } from './photo'
import { dateRange, escapeHtml, prettyUrl, textToHtml } from './utils'

/* -------------------------------------------------------------------------- */
/*  Theme tokens                                                               */
/* -------------------------------------------------------------------------- */

export const RESUME_FONTS: Record<Theme['font'], string> = {
  inter: "'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  poppins: "'Poppins', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  montserrat: "'Montserrat Variable', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  arimo: "'Arimo Variable', 'Inter Variable', ui-sans-serif, system-ui, sans-serif",
  serif: "'Source Serif 4', Georgia, 'Times New Roman', serif",
  mono: "'JetBrains Mono', ui-monospace, Menlo, monospace",
}

export const FONT_OPTIONS: { value: Theme['font']; label: string; note: string; preview: string }[] = [
  { value: 'inter', label: 'Inter', note: 'Clean, modern sans', preview: "'Inter Variable', sans-serif" },
  { value: 'poppins', label: 'Poppins', note: 'Geometric, confident', preview: "'Poppins', sans-serif" },
  { value: 'montserrat', label: 'Montserrat', note: 'Wide, contemporary', preview: "'Montserrat Variable', sans-serif" },
  { value: 'arimo', label: 'Arimo', note: 'Neutral, Arial-like', preview: "'Arimo Variable', sans-serif" },
  { value: 'serif', label: 'Source Serif', note: 'Classic, editorial', preview: "'Source Serif 4', Georgia, serif" },
  { value: 'mono', label: 'JetBrains Mono', note: 'Technical, precise', preview: "'JetBrains Mono', monospace" },
]

/** Optional display names for built-in sections, supplied by a template. */
export type SectionLabels = Partial<Record<SectionId, string>>

export const ACCENT_PRESETS = ['#4f46e5', '#0f766e', '#b91c1c', '#1d4ed8', '#9333ea', '#0c4a6e', '#78350f', '#334155']

/* -------------------------------------------------------------------------- */
/*  Section markup                                                             */
/* -------------------------------------------------------------------------- */

const esc = escapeHtml

type EditKind = 'multiline' | 'dates' | 'month'

/** Marks a rendered text node so the document editor can commit edits back to the resume. */
function editAttr(path: string, kind?: EditKind) {
  return ` data-edit="${esc(path)}"${
    kind === 'multiline' ? ' data-edit-multiline="true"' : kind ? ` data-edit-type="${kind}"` : ''
  }`
}

function hasText(value: string | undefined | null) {
  return Boolean(value && value.trim())
}

/** True when a section would render nothing at all. */
export function sectionHasContent(id: SectionId, resume: Resume): boolean {
  switch (id) {
    case 'summary':
      return hasText(resume.summary)
    case 'experience':
      return resume.experience.some((e) => hasText(e.role) || hasText(e.company) || e.bullets.some(hasText))
    case 'education':
      return resume.education.some((e) => hasText(e.school) || hasText(e.degree))
    case 'skills':
      return resume.skills.some((g) => hasText(g.group) || g.items.some(hasText))
    case 'projects':
      return resume.projects.some((p) => hasText(p.name) || p.bullets.some(hasText))
    case 'certifications':
      return resume.certifications.some((c) => hasText(c.name))
    case 'languages':
      return resume.languages.some((l) => hasText(l.name))
    case 'custom':
      return resume.custom.some((c) => hasText(c.title) && (hasText(c.text) || c.items.some(hasText)))
    default:
      return false
  }
}

function bullets(items: string[], editPrefix?: string) {
  const clean = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => hasText(item))
  if (!clean.length) return ''
  return `<ul class="bullets">${clean
    .map(({ item, index }) => `<li${editPrefix ? editAttr(`${editPrefix}.${index}`) : ''}>${esc(item)}</li>`)
    .join('')}</ul>`
}

type EntryHeadEdit = {
  title?: string
  org?: string
  dates?: string
  datesType?: 'dates' | 'month'
  location?: string
}

function entryHead(title: string, org: string, dates: string, location: string, extra = '', edit: EntryHeadEdit = {}) {
  const headline = [
    title && `<span class="entry-title"${edit.title ? editAttr(edit.title) : ''}>${esc(title)}</span>`,
    org && `<span class="entry-org"${edit.org ? editAttr(edit.org) : ''}>${esc(org)}</span>`,
  ]
    .filter(Boolean)
    .join('')
  const meta = [
    dates && `<span class="dates"${edit.dates ? editAttr(edit.dates, edit.datesType) : ''}>${esc(dates)}</span>`,
    location && `<span class="entry-location"${edit.location ? editAttr(edit.location) : ''}>${esc(location)}</span>`,
  ]
    .filter(Boolean)
    .join('')
  return `<div class="entry-head${extra}"><div class="entry-headline">${headline}</div>${
    meta ? `<div class="entry-meta">${meta}</div>` : ''
  }</div>`
}

function sectionShell(id: SectionId, title: string, body: string, variant = '', titleAttr = '') {
  return `<section class="sec sec-${id}${variant ? ` ${variant}` : ''}" data-section="${id}"><h2 class="sec-title"${titleAttr}>${esc(
    title,
  )}</h2><div class="sec-body">${body}</div></section>`
}

export function renderSection(id: SectionId, resume: Resume, labels?: SectionLabels): string {
  if (!sectionHasContent(id, resume)) return ''
  const title = (fallback: string) => labels?.[id]?.trim() || fallback

  switch (id) {
    case 'summary':
      return sectionShell(
        id,
        title('Summary'),
        `<div class="summary"${editAttr('summary', 'multiline')}>${textToHtml(resume.summary)}</div>`,
      )

    case 'experience': {
      const entries = resume.experience
        .map((e, index) => {
          if (!(hasText(e.role) || hasText(e.company) || e.bullets.some(hasText))) return ''
          const title = e.role || e.company
          const org = e.role ? e.company : ''
          const head = entryHead(title, org, dateRange(e.start, e.end, e.current), e.location, '', {
            title: e.role ? `experience.${index}.role` : `experience.${index}.company`,
            org: e.role && e.company ? `experience.${index}.company` : undefined,
            dates: `experience.${index}.dates`,
            datesType: 'dates',
            location: e.location ? `experience.${index}.location` : undefined,
          })
          const body = e.summary
            ? `<div class="entry-body"${editAttr(`experience.${index}.summary`, 'multiline')}>${textToHtml(e.summary)}</div>`
            : ''
          return `<article class="entry">${head}${body}${bullets(e.bullets, `experience.${index}.bullets`)}</article>`
        })
        .join('')
      return sectionShell(id, title('Experience'), entries)
    }

    case 'education': {
      const entries = resume.education
        .map((e, index) => {
          if (!(hasText(e.school) || hasText(e.degree))) return ''
          const degree = [e.degree, e.field ? (e.degree ? `in ${e.field}` : e.field) : ''].filter(Boolean).join(' ')
          const head = entryHead(degree || e.school, degree ? e.school : '', dateRange(e.start, e.end), e.location, '', {
            title: degree ? `education.${index}.degree` : `education.${index}.school`,
            org: degree && e.school ? `education.${index}.school` : undefined,
            dates: `education.${index}.dates`,
            datesType: 'dates',
            location: e.location ? `education.${index}.location` : undefined,
          })
          const body = e.details
            ? `<div class="entry-body"${editAttr(`education.${index}.details`, 'multiline')}>${textToHtml(e.details)}</div>`
            : ''
          return `<article class="entry">${head}${body}</article>`
        })
        .join('')
      return sectionShell(id, title('Education'), entries)
    }

    case 'skills': {
      const groups = resume.skills
        .map((g, index) => {
          if (!(hasText(g.group) || g.items.some(hasText))) return ''
          const chips = g.items
            .map((item, itemIndex) => ({ item, itemIndex }))
            .filter(({ item }) => hasText(item))
            .map(({ item, itemIndex }) => `<li class="chip"${editAttr(`skills.${index}.items.${itemIndex}`)}>${esc(item)}</li>`)
            .join('')
          return `<div class="skill-group">${
            hasText(g.group) ? `<span class="skill-group-label"${editAttr(`skills.${index}.group`)}>${esc(g.group)}</span>` : ''
          }<ul class="chips">${chips}</ul></div>`
        })
        .join('')
      return sectionShell(id, title('Skills'), groups)
    }

    case 'projects': {
      const entries = resume.projects
        .map((p, index) => {
          if (!(hasText(p.name) || p.bullets.some(hasText))) return ''
          const name = esc(p.name)
          const linked = hasText(p.url) ? `<a class="entry-link" href="${esc(p.url)}">${name}</a>` : name
          const tech = p.tech
            .map((item, itemIndex) => ({ item, itemIndex }))
            .filter(({ item }) => hasText(item))
          const stack = tech.length
            ? `<ul class="chips chips-inline">${tech
                .map(({ item, itemIndex }) => `<li class="chip"${editAttr(`projects.${index}.tech.${itemIndex}`)}>${esc(item)}</li>`)
                .join('')}</ul>`
            : ''
          return `<article class="entry"><div class="entry-head"><div class="entry-headline"><span class="entry-title"${editAttr(
            `projects.${index}.name`,
          )}>${linked}</span>${stack}</div>${
            hasText(p.url)
              ? `<div class="entry-meta"><span class="entry-url"${editAttr(`projects.${index}.url`)}>${esc(prettyUrl(p.url))}</span></div>`
              : ''
          }</div>${bullets(p.bullets, `projects.${index}.bullets`)}</article>`
        })
        .join('')
      return sectionShell(id, title('Projects'), entries)
    }

    case 'certifications': {
      const rows = resume.certifications
        .map((c, index) => {
          if (!hasText(c.name)) return ''
          const issuer = hasText(c.issuer)
            ? `<span class="cert-issuer"${editAttr(`certifications.${index}.issuer`)}>${esc(c.issuer)}</span>`
            : ''
          const date = hasText(c.date)
            ? `<span class="dates"${editAttr(`certifications.${index}.date`, 'month')}>${esc(dateRange(c.date, ''))}</span>`
            : ''
          return `<li class="cert"><span class="cert-main"><span class="cert-name"${editAttr(
            `certifications.${index}.name`,
          )}>${esc(c.name)}</span>${issuer}</span>${date}</li>`
        })
        .join('')
      return sectionShell(id, title('Certifications'), `<ul class="cert-list">${rows}</ul>`)
    }

    case 'languages': {
      const rows = resume.languages
        .map((l, index) => {
          if (!hasText(l.name)) return ''
          return `<li class="lang"><span class="lang-name"${editAttr(`languages.${index}.name`)}>${esc(l.name)}</span>${
            hasText(l.level)
              ? `<span class="lang-level"${editAttr(`languages.${index}.level`)}>${esc(l.level)}</span>`
              : ''
          }</li>`
        })
        .join('')
      return sectionShell(id, title('Languages'), `<ul class="lang-list">${rows}</ul>`)
    }

    case 'custom': {
      return resume.custom
        .map((c, index) => {
          if (!(hasText(c.title) && (hasText(c.text) || c.items.some(hasText)))) return ''
          const body = `${
            c.text ? `<div class="entry-body"${editAttr(`custom.${index}.text`, 'multiline')}>${textToHtml(c.text)}</div>` : ''
          }${bullets(c.items, `custom.${index}.items`)}`
          return sectionShell(id, c.title, body, 'sec-custom-item', editAttr(`custom.${index}.title`))
        })
        .join('')
    }

    default:
      return ''
  }
}

/* -------------------------------------------------------------------------- */
/*  Header                                                                     */
/* -------------------------------------------------------------------------- */

export function renderHeader(
  resume: Resume,
  options?: { photo?: boolean; shortSocialLinks?: boolean },
): string {
  const { basics } = resume
  const shortSocial = options?.shortSocialLinks === true
  const contacts: string[] = []
  if (hasText(basics.email))
    contacts.push(
      `<li class="contact"><a href="mailto:${esc(basics.email)}"><span${editAttr('basics.email')}>${esc(basics.email)}</span></a></li>`,
    )
  if (hasText(basics.phone)) contacts.push(`<li class="contact"><span${editAttr('basics.phone')}>${esc(basics.phone)}</span></li>`)
  if (hasText(basics.location))
    contacts.push(`<li class="contact"><span${editAttr('basics.location')}>${esc(basics.location)}</span></li>`)
  if (hasText(basics.website))
    contacts.push(
      `<li class="contact"><a href="${esc(linkHref(basics.website))}"><span${editAttr('basics.website')}>${esc(
        prettyUrl(basics.website),
      )}</span></a></li>`,
    )
  if (hasText(basics.linkedin)) {
    const href = linkHref(basics.linkedin)
    contacts.push(
      shortSocial
        ? `<li class="contact contact-social"><a href="${esc(href)}" title="${esc(href)}">LinkedIn</a></li>`
        : `<li class="contact"><a href="${esc(href)}"><span${editAttr('basics.linkedin')}>${esc(
            prettyUrl(basics.linkedin),
          )}</span></a></li>`,
    )
  }
  if (hasText(basics.github)) {
    const href = linkHref(basics.github)
    contacts.push(
      shortSocial
        ? `<li class="contact contact-social"><a href="${esc(href)}" title="${esc(href)}">GitHub</a></li>`
        : `<li class="contact"><a href="${esc(href)}"><span${editAttr('basics.github')}>${esc(
            prettyUrl(basics.github),
          )}</span></a></li>`,
    )
  }

  const name = esc(basics.fullName || 'Your Name')
  const headline = hasText(basics.headline) ? `<p class="headline"${editAttr('basics.headline')}>${esc(basics.headline)}</p>` : ''
  const main = `<div class="header-main"><h1 class="name"${editAttr('basics.fullName')}>${name}</h1>${headline}</div>`
  // Only templates that opt in (`supportsPhoto`) render the portrait, and only
  // inline image data URLs are ever emitted — arbitrary URLs/scripts are dropped.
  const photo =
    options?.photo === true && basics.photoVisible && isPhotoDataUrl(basics.photo)
      ? `<div class="header-photo-wrap"><img class="header-photo" src="${esc(basics.photo)}" alt="${esc(basics.fullName || 'Profile photo')}" /></div>`
      : ''
  const top = photo ? `<div class="header-top">${photo}${main}</div>` : main
  return `<header class="resume-header">${top}${
    contacts.length ? `<ul class="contacts">${contacts.join('')}</ul>` : ''
  }</header>`
}

function linkHref(value: string) {
  const trimmed = value.trim()
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

/* -------------------------------------------------------------------------- */
/*  Document assembly                                                          */
/* -------------------------------------------------------------------------- */

export type SectionBuckets = {
  main: string
  sidebar: string
  footer: string
}

export type BucketOptions = {
  /** Rename built-in sections for this template (e.g. Summary → Profile). */
  labels?: SectionLabels
  /** Skip summary here because the template renders it through its own {{summary}} slot. */
  omitSummary?: boolean
}

export function buildSectionBuckets(resume: Resume, hasSidebar: boolean, options?: BucketOptions): SectionBuckets {
  const visible = resume.meta.sectionOrder
    .filter((id): id is SectionId => (SECTION_IDS_SET as Set<string>).has(id))
    .filter((id) => !resume.meta.hiddenSections.includes(id))
    .filter((id) => sectionHasContent(id, resume))

  const sidebarSet = new Set(hasSidebar ? resume.meta.sidebarSections : [])
  const buckets: SectionBuckets = { main: '', sidebar: '', footer: '' }

  for (const id of visible) {
    if (options?.omitSummary && id === 'summary') continue
    const html = renderSection(id, resume, options?.labels)
    if (!html) continue
    if (sidebarSet.has(id)) buckets.sidebar += html
    else buckets.main += html
  }
  return buckets
}

const SECTION_IDS_SET = new Set<string>(Object.keys(SECTION_LABELS))

export const BASE_CSS = `
*, *::before, *::after { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: #fff; color: var(--ink); font-family: var(--font); font-size: var(--fs); line-height: var(--lh); }
a { color: inherit; text-decoration: none; }
h1, h2, h3, h4, p, ul, li { margin: 0; padding: 0; }
ul { list-style: none; }
.page { width: 210mm; min-height: 297mm; padding: var(--page-pad); background: #fff; position: relative; }
/* Explicit lengths (not the "A4" keyword) are the most reliably honoured form
   in Chrome/Edge: they pin the sheet to A4 and hide the paper-size selector so
   the export can't silently fall back to US Letter (which centres the A4 page
   and leaves white bars down both sides). Keep margin at 0 so the full-bleed
   template art reaches the paper edge. */
@page { size: 210mm 297mm; margin: 0; }
/* Auto-fit: the preview frame sets --fit so an overflowing sheet is scaled down to
   one A4 page. Width and min-height grow by the same inverse factor, keeping the
   printed sheet exactly 210 × 297 mm. data-measure releases min-height while
   measuring the natural content height. */
html[data-autofit][data-fit] body { zoom: var(--fit, 1); }
html[data-autofit][data-fit] .page { width: calc(210mm / var(--fit, 1)); min-height: calc(297mm / var(--fit, 1)); }
html[data-measure] .page { min-height: 0 !important; }
.resume-header { margin-bottom: calc(var(--fs) * 1.1); }
.resume-header .header-top { display: flex; align-items: center; gap: calc(var(--fs) * 0.9); }
.resume-header .header-main { min-width: 0; }
.resume-header .header-photo-wrap { position: relative; flex: 0 0 auto; width: calc(var(--fs) * 4.4); height: calc(var(--fs) * 4.4); }
.resume-header .header-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
.resume-header .name { font-size: calc(var(--fs) * 2); font-weight: 700; line-height: 1.1; letter-spacing: -0.015em; }
.resume-header .headline { font-size: calc(var(--fs) * 1.08); color: #4b5563; margin-top: calc(var(--fs) * 0.18); }
.resume-header .contacts { display: flex; flex-wrap: wrap; gap: calc(var(--fs) * 0.4) calc(var(--fs) * 0.9); margin-top: calc(var(--fs) * 0.5); font-size: calc(var(--fs) * 0.92); color: #374151; }
.sec + .sec { margin-top: calc(var(--fs) * 1.05); }
.sec-title { font-size: calc(var(--fs) * 0.92); font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); margin-bottom: calc(var(--fs) * 0.45); }
.sec-body > * + * { margin-top: calc(var(--fs) * 0.6); }
.entry { break-inside: avoid; }
.entry + .entry { margin-top: calc(var(--fs) * 0.6); }
.entry-head { display: flex; justify-content: space-between; align-items: baseline; gap: var(--fs); }
.entry-headline { min-width: 0; }
.entry-title { font-weight: 650; color: #111827; }
.entry-org { color: #374151; }
.entry-org::before { content: ' · '; color: #9ca3af; }
.entry-meta { text-align: right; white-space: nowrap; color: #4b5563; font-size: calc(var(--fs) * 0.92); display: flex; gap: calc(var(--fs) * 0.5); }
.entry-location { color: #6b7280; }
.entry-location::before { content: '·'; margin-right: calc(var(--fs) * 0.35); color: #cbd5e1; }
.entry-body { margin-top: calc(var(--fs) * 0.15); color: #1f2937; }
.entry-body p + p { margin-top: calc(var(--fs) * 0.35); }
.bullets { margin-top: calc(var(--fs) * 0.22); }
.bullets li { position: relative; padding-left: calc(var(--fs) * 1.05); color: #1f2937; break-inside: avoid; }
.bullets li + li { margin-top: calc(var(--fs) * 0.15); }
.bullets li::before { content: '•'; position: absolute; left: calc(var(--fs) * 0.18); color: var(--accent); }
.chips { display: flex; flex-wrap: wrap; gap: calc(var(--fs) * 0.24) calc(var(--fs) * 0.4); }
.chip { font-size: calc(var(--fs) * 0.92); color: #1f2937; }
.chip::after { content: ','; color: #9ca3af; }
.chip:last-child::after { content: ''; }
.skill-group { display: flex; gap: calc(var(--fs) * 0.5); }
.skill-group-label { font-weight: 650; color: #111827; white-space: nowrap; }
.cert-list, .lang-list { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.2); }
.cert, .lang { display: flex; justify-content: space-between; gap: var(--fs); }
.cert-main { display: flex; gap: calc(var(--fs) * 0.4); flex-wrap: wrap; }
.cert-issuer, .lang-level { color: #4b5563; }
.cert-issuer::before, .lang-level::before { content: '·'; margin-right: calc(var(--fs) * 0.4); color: #9ca3af; }
.chips-inline { margin-left: calc(var(--fs) * 0.35); }
.entry-link { text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--accent) 45%, transparent); text-underline-offset: 2px; }
`

/**
 * The printable document title, which the PDF filename is derived from.
 * Falls back to the person's name when the internal title was never set, so
 * agents that omit `meta.title` don't ship "My Resume.pdf".
 */
export function resumeDocumentTitle(resume: Resume): string {
  const title = resume.meta.title.trim()
  if (title && title !== 'My Resume') return title
  const name = resume.basics.fullName.trim()
  return name ? `${name} — Resume` : title || 'Resume'
}

export type BuildDocumentInput = {
  resume: Resume
  templateHtml: string
  templateCss: string
  fontHrefs: string[]
  /** Optional section title overrides defined by the template. */
  sectionLabels?: SectionLabels
  /** Whether the template renders the uploaded portrait (see `ResumeTemplate.supportsPhoto`). */
  supportsPhoto?: boolean
  /** Label LinkedIn/GitHub contacts instead of printing their URLs (see `ResumeTemplate.shortSocialLinks`). */
  shortSocialLinks?: boolean
}

/** Renders the complete print-ready document for the preview iframe. */
export function buildResumeDocument({
  resume,
  templateHtml,
  templateCss,
  fontHrefs,
  sectionLabels,
  supportsPhoto,
  shortSocialLinks,
}: BuildDocumentInput): string {
  const hasSidebar = /\{\{\s*sidebar\s*\}\}/.test(templateHtml)
  // A {{summary}} slot takes the summary out of the columns so templates can
  // place it full-width (above a two-column body, for example).
  const hasSummarySlot = /\{\{\s*summary\s*\}\}/.test(templateHtml)
  const buckets = buildSectionBuckets(resume, hasSidebar, { labels: sectionLabels, omitSummary: hasSummarySlot })
  const header = renderHeader(resume, {
    photo: supportsPhoto === true,
    shortSocialLinks: shortSocialLinks === true,
  })

  const filled = templateHtml
    .replace(/\{\{\s*header\s*\}\}/g, header)
    .replace(/\{\{\s*sidebar\s*\}\}/g, buckets.sidebar)
    .replace(/\{\{\s*main\s*\}\}/g, buckets.main)
    .replace(/\{\{\s*footer\s*\}\}/g, buckets.footer)
    .replace(/\{\{\s*summary\s*\}\}/g, () => renderSection('summary', resume, sectionLabels))

  const theme = resume.meta.theme
  const vars = `--font:${RESUME_FONTS[theme.font]};--fs:${theme.fontSize}pt;--lh:${theme.lineHeight};--accent:${theme.accent};--ink:#111827;--page-pad:${theme.margin}mm;`
  const autoFit = theme.fitToOnePage !== false ? ' data-autofit' : ''

  return `<!doctype html><html${autoFit}><head><meta charset="utf-8" />
<title>${esc(resumeDocumentTitle(resume))}</title>
${fontHrefs.map((href) => `<link rel="stylesheet" href="${href}" />`).join('')}
<style>:root{${vars}}</style>
<style>${BASE_CSS}</style>
<style>${templateCss}</style>
</head><body>${filled}</body></html>`
}
