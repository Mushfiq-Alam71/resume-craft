// Sanity checks for the rendering pipeline. Run with `bun run test:engine`.
import { buildResumeDocument, buildSectionBuckets, renderSection, resumeDocumentTitle } from '../src/lib/render'
import { parseResume } from '../src/lib/schema'
import { sampleResume } from '../src/lib/sample'
import { mergeResume, adoptContent } from '../src/lib/merge'
import { buildBackup, readBackup } from '../src/lib/backup'
import { classicTemplate } from '../src/templates/classic'
import { modernTemplate } from '../src/templates/modern'
import { compactTemplate } from '../src/templates/compact'
import { builtInTemplates } from '../src/templates'
import { applyTemplate } from '../src/lib/apply-template'
import { parseImportValue, readEditorParams } from '../src/lib/url-params'
import { fixSeparatorSpacing } from '../src/lib/template-utils'
import { applyDocumentEdit } from '../src/lib/document-edit'
import { readRenderRequest } from '../server/render-document'

let failures = 0

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    failures++
    console.error(`  FAIL ${name}`)
  }
}

function throws(run: () => unknown) {
  try {
    run()
    return false
  } catch {
    return true
  }
}

console.log('templates render')
for (const template of [classicTemplate, modernTemplate, compactTemplate]) {
  const html = buildResumeDocument({
    resume: sampleResume,
    templateHtml: template.html,
    templateCss: template.css,
    fontHrefs: [],
  })
  check(`${template.id}: produces a page`, html.includes('class="page"'))
  check(`${template.id}: no leftover placeholders`, !/\{\{(header|sidebar|main|footer)\}\}/.test(html))
  check(`${template.id}: includes experience`, html.includes('data-section="experience"'))
  check(`${template.id}: closes html`, html.trimEnd().endsWith('</html>'))
}

console.log('sidebar routing')
const sidebarBuckets = buildSectionBuckets(
  { ...sampleResume, meta: { ...sampleResume.meta, sidebarSections: ['skills'] } },
  true,
)
check('skills land in the sidebar', sidebarBuckets.sidebar.includes('data-section="skills"'))
check('experience stays in main', sidebarBuckets.main.includes('data-section="experience"'))
const noSidebar = buildSectionBuckets(sampleResume, false)
check('sidebar is empty without a slot', noSidebar.sidebar === '')

console.log('visibility')
const hidden = buildSectionBuckets(
  { ...sampleResume, meta: { ...sampleResume.meta, hiddenSections: ['summary'] } },
  false,
)
check('hidden sections are dropped', !hidden.main.includes('data-section="summary"'))

console.log('escaping')
const nasty = parseResume({
  basics: { fullName: '<img src=x onerror=alert(1)>', email: 'a"b@c.com' },
  summary: '<script>alert(1)</script>',
  experience: [{ role: '<b>CEO</b>', company: 'X', bullets: ['<script>bad()</script>'] }],
})
const nastyHtml = buildResumeDocument({
  resume: nasty,
  templateHtml: classicTemplate.html,
  templateCss: classicTemplate.css,
  fontHrefs: [],
})
check('user html is escaped', !nastyHtml.includes('<script>alert(1)</script>'))
check('bullets are escaped', !nastyHtml.includes('<script>bad()</script>'))
check('script tags are entity encoded', nastyHtml.includes('&lt;script&gt;'))

console.log('photo')
const photoDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
const limeTemplate = builtInTemplates.find((t) => t.id === 'lime')!
const build = (resume: ReturnType<typeof parseResume>, template = limeTemplate) =>
  buildResumeDocument({
    resume,
    templateHtml: template.html,
    templateCss: template.css,
    fontHrefs: [],
    supportsPhoto: template.supportsPhoto,
  })
const withPhoto = parseResume({ basics: { fullName: 'Alex Morgan', photo: photoDataUrl } })
const photoHtml = build(withPhoto)
check('photo renders in the header', photoHtml.includes('class="header-photo"'))
check('photo src survives', photoHtml.includes(`src="${photoDataUrl}"`))
check('photo has alt text', photoHtml.includes('alt="Alex Morgan"'))
check('no photo when unset', !build(sampleResume).includes('class="header-photo"'))
check(
  'show toggle hides the photo',
  !build(parseResume({ basics: { photo: photoDataUrl, photoVisible: false } })).includes('class="header-photo"'),
)
check(
  'non-image urls are dropped',
  !build(parseResume({ basics: { photo: 'javascript:alert(1)' } })).includes('class="header-photo"'),
)
check(
  'malformed data urls are dropped',
  !build(parseResume({ basics: { photo: `${photoDataUrl}" onerror="alert(1)` } })).includes('onerror'),
)
for (const template of builtInTemplates) {
  const html = build(withPhoto, template)
  const expected = template.supportsPhoto === true
  check(`${template.id}: ${expected ? 'renders' : 'omits'} the photo`, html.includes('class="header-photo"') === expected)
}

console.log('social links')
const cobaltTemplate = builtInTemplates.find((t) => t.id === 'cobalt')!
const longLinkedIn = 'linkedin.com/in/alexmorgan-with-a-really-long-profile-handle-1234567890'
const socialResume = parseResume({
  basics: { fullName: 'Alex Morgan', linkedin: longLinkedIn, github: 'https://github.com/alexmorgan' },
})
const socialBuild = (template: typeof limeTemplate) =>
  buildResumeDocument({
    resume: socialResume,
    templateHtml: template.html,
    templateCss: template.css,
    fontHrefs: [],
    shortSocialLinks: template.shortSocialLinks,
  })
const cobaltSocialHtml = socialBuild(cobaltTemplate)
check('cobalt: LinkedIn is rendered as a label', cobaltSocialHtml.includes('>LinkedIn</a>'))
check('cobalt: GitHub is rendered as a label', cobaltSocialHtml.includes('>GitHub</a>'))
check(
  'cobalt: LinkedIn label links to the full profile url',
  cobaltSocialHtml.includes(`href="https://${longLinkedIn}"`),
)
check(
  'cobalt: GitHub label links to the full profile url',
  cobaltSocialHtml.includes('href="https://github.com/alexmorgan"'),
)
check(
  'cobalt: hovering a social label shows its url',
  cobaltSocialHtml.includes(`title="https://${longLinkedIn}"`) &&
    cobaltSocialHtml.includes('title="https://github.com/alexmorgan"'),
)
check(
  'cobalt: long social urls are not printed as text',
  !cobaltSocialHtml.includes(`>${longLinkedIn}<`) && !cobaltSocialHtml.includes('>github.com/alexmorgan<'),
)
check(
  'other templates still print raw social urls',
  socialBuild(limeTemplate).includes('linkedin.com/in/alexmorgan-with-a-really-long-profile-handle-1234567890'),
)

console.log('empty sections')
const empty = buildSectionBuckets(parseResume({}), true)
check('empty resume renders nothing', empty.main === '' && empty.sidebar === '')

console.log('custom sections')
const custom = parseResume({
  custom: [{ title: 'Publications', items: ['Paper A', 'Paper B'] }],
})
const customHtml = renderSection('custom', custom)
check('custom section title renders', customHtml.includes('Publications'))
check('custom bullets render', customHtml.includes('Paper A'))

console.log('built-in templates')
for (const template of builtInTemplates) {
  const resume = parseResume(structuredClone(sampleResume))
  applyTemplate(resume, template)
  const html = buildResumeDocument({
    resume,
    templateHtml: template.html,
    templateCss: template.css,
    fontHrefs: [],
    sectionLabels: template.sectionLabels,
  })
  check(`${template.id}: produces a page`, html.includes('class="page"'))
  check(`${template.id}: no leftover placeholders`, !/\{\{(header|summary|sidebar|main|footer)\}\}/.test(html))
  check(`${template.id}: includes experience`, html.includes('data-section="experience"'))
  check(`${template.id}: closes html`, html.trimEnd().endsWith('</html>'))
}
const pinned = parseResume({})
applyTemplate(pinned, builtInTemplates.find((t) => t.id === 'lime')!)
check(
  'template sidebar defaults get pinned',
  pinned.meta.sidebarSections.join(',') === 'skills,education,certifications,languages',
)
check('template section labels rename headings', renderSection('summary', sampleResume, { summary: 'Profile' }).includes('Profile'))

console.log('template spacing')
check('classic: company separator keeps its space', classicTemplate.css.includes(".entry-org::before { content: ', '; }"))
check(
  'classic: skills label is separated from its items',
  classicTemplate.css.includes('.skill-group-label { display: inline; margin-right:'),
)
const fixedSpacing = fixSeparatorSpacing(".a::before { content: ','; } .b::after { content: ';' } .c { content: ', '; }")
check('template spacing: comma gets a trailing space', fixedSpacing.css.includes("content: ', ';") && fixedSpacing.changes === 2)
check('template spacing: already-spaced rules are left alone', fixedSpacing.css.endsWith(".c { content: ', '; }"))

console.log('document editing')
const editableResume = parseResume({
  basics: { fullName: 'Taylor Agent', headline: 'Engineer', email: 'taylor@example.com' },
  summary: 'Line one.\n\nLine two.',
  experience: [
    {
      role: 'Engineer',
      company: 'Test Co',
      location: 'Remote',
      start: '2022-03',
      current: true,
      bullets: ['Shipped X', ''],
    },
  ],
  education: [{ school: 'State U', degree: 'B.S.', field: 'CS', start: '2018-09', end: '2022-05' }],
  skills: [{ group: 'Languages', items: ['TypeScript', 'Go'] }],
  projects: [{ name: 'Tool', url: 'github.com/x/tool', tech: ['TS'], bullets: ['Built'] }],
  certifications: [{ name: 'Cert', issuer: 'Org', date: '2021-05' }],
  languages: [{ name: 'English', level: 'Native' }],
  custom: [{ title: 'Awards', items: ['Winner'] }],
})
const editableHtml = buildResumeDocument({
  resume: editableResume,
  templateHtml: classicTemplate.html,
  templateCss: classicTemplate.css,
  fontHrefs: [],
})
check('document editing: header text is annotated', editableHtml.includes('data-edit="basics.fullName"'))
check(
  'document editing: experience fields and bullet indices are annotated',
  editableHtml.includes('data-edit="experience.0.role"') &&
    editableHtml.includes('data-edit="experience.0.company"') &&
    editableHtml.includes('data-edit="experience.0.bullets.0"'),
)
check('document editing: summary is multiline', editableHtml.includes('data-edit="summary" data-edit-multiline="true"'))
check(
  'document editing: skills, projects, certs, languages and custom fields are annotated',
  editableHtml.includes('data-edit="skills.0.items.1"') &&
    editableHtml.includes('data-edit="projects.0.name"') &&
    editableHtml.includes('data-edit="certifications.0.date" data-edit-type="month"') &&
    editableHtml.includes('data-edit="languages.0.level"') &&
    editableHtml.includes('data-edit="custom.0.title"'),
)
const editedDraft = structuredClone(editableResume)
applyDocumentEdit(editedDraft, 'basics.fullName', '  Taylor   Agent  ')
applyDocumentEdit(editedDraft, 'summary', 'First para.\n\n\nSecond para.', 'multiline')
applyDocumentEdit(editedDraft, 'experience.0.role', 'Staff Engineer')
applyDocumentEdit(editedDraft, 'experience.0.dates', 'Jan 2021 – Present', 'dates')
applyDocumentEdit(editedDraft, 'experience.0.bullets.0', 'Shipped Y')
applyDocumentEdit(editedDraft, 'education.0.degree', 'M.S. in CS')
applyDocumentEdit(editedDraft, 'education.0.dates', 'Sep 2018 – May 2022', 'dates')
applyDocumentEdit(editedDraft, 'skills.0.items.1', 'Rust')
applyDocumentEdit(editedDraft, 'certifications.0.date', 'Jun 2022', 'month')
applyDocumentEdit(editedDraft, 'custom.0.items.0', 'Grand Prize')
check('document editing: text is committed and whitespace trimmed', editedDraft.basics.fullName === 'Taylor Agent')
check(
  'document editing: multiline summary keeps paragraphs',
  editedDraft.summary === 'First para.\n\nSecond para.',
)
check(
  'document editing: dates are parsed back into start/end/current',
  editedDraft.experience[0].start === '2021-01' &&
    editedDraft.experience[0].end === '' &&
    editedDraft.experience[0].current === true &&
    editedDraft.education[0].start === '2018-09' &&
    editedDraft.education[0].end === '2022-05',
)
check('document editing: degree line replaces degree + field', editedDraft.education[0].degree === 'M.S. in CS' && editedDraft.education[0].field === '')
check('document editing: skills, bullets and cert date update', editedDraft.skills[0].items[1] === 'Rust' && editedDraft.experience[0].bullets[0] === 'Shipped Y' && editedDraft.certifications[0].date === '2022-06')
check('document editing: custom item updates', editedDraft.custom[0].items[0] === 'Grand Prize')
check('document editing: unknown paths are ignored', (() => {
  const copy = structuredClone(editedDraft)
  applyDocumentEdit(copy, 'experience.99.role', 'Nope')
  applyDocumentEdit(copy, 'skills.0.items.9', 'Nope')
  return copy.experience.length === 1 && copy.skills[0].items.length === 2
})())

console.log('auto-fit')
const fitHtml = buildResumeDocument({
  resume: parseResume({}),
  templateHtml: classicTemplate.html,
  templateCss: classicTemplate.css,
  fontHrefs: [],
})
check('fit to one page is on by default', fitHtml.includes('<html data-autofit>'))
const noFitHtml = buildResumeDocument({
  resume: parseResume({ meta: { theme: { fitToOnePage: false } } }),
  templateHtml: classicTemplate.html,
  templateCss: classicTemplate.css,
  fontHrefs: [],
})
check('fit to one page can be turned off', !noFitHtml.includes('<html data-autofit>'))
check('auto-fit CSS rules are bundled', fitHtml.includes('html[data-autofit][data-fit] body'))

console.log('merging imports')
const incoming = parseResume({
  basics: { fullName: 'Alex Morgan', email: '' },
  experience: [
    { role: 'Senior Frontend Engineer', company: 'Linear', bullets: ['Duplicate role'] },
    { role: 'Staff Engineer', company: 'Vercel', bullets: ['New role'] },
  ],
  skills: [{ group: 'Languages', items: ['TypeScript', 'Go'] }],
})
const merged = mergeResume(sampleResume, incoming)
check('merge keeps existing roles', merged.experience.length === sampleResume.experience.length + 1)
check('merge skips duplicates', !merged.experience.some((role) => role.company === 'Linear' && role.role === 'Senior Frontend Engineer' && role.bullets.includes('Duplicate role')))
check('merge adds new role', merged.experience.some((role) => role.company === 'Vercel'))
check('merge unions skills', merged.skills[0].items.includes('Go') && merged.skills[0].items.includes('TypeScript'))
check('merge fills empty basics', merged.basics.fullName === 'Alex Morgan')
check('merge keeps existing email', merged.basics.email === sampleResume.basics.email)
check('merge keeps the photo', mergeResume(withPhoto, incoming).basics.photo === photoDataUrl)

console.log('adopting content')
const adopted = adoptContent({ ...sampleResume, meta: { ...sampleResume.meta, templateId: 'modern' } }, incoming)
check('adopt keeps template', adopted.meta.templateId === 'modern')
check('adopt replaces content', adopted.experience.length === 2)

console.log('backups')
const backup = buildBackup(sampleResume)
const restored = readBackup(JSON.stringify(backup))
check('backup round-trips the resume', restored.resume.basics.fullName === sampleResume.basics.fullName)
check('backup keeps the photo', readBackup(JSON.stringify(buildBackup(withPhoto))).resume.basics.photo === photoDataUrl)
check('backup rejects junk', (() => {
  try {
    readBackup('{"nope":true}')
    return false
  } catch {
    return true
  }
})())

console.log('url handoff')
const handoffResume = parseResume({
  basics: { fullName: 'Taylor Agent', email: 'taylor@example.com' },
  summary: 'Automation engineer.',
  experience: [{ role: 'Engineer', company: 'Test Co', bullets: ['Shipped a headless pipeline.'] }],
})
const base64Payload = Buffer.from(JSON.stringify(handoffResume)).toString('base64url')
const fromBase64 = parseImportValue(base64Payload)
check('base64url import decodes', fromBase64.resume.basics.fullName === 'Taylor Agent')
check('base64url import keeps experience', fromBase64.resume.experience.length === 1)
check('base64url import accepts padding-free input', !base64Payload.includes('='))
const fromJson = parseImportValue(JSON.stringify({ resume: handoffResume }))
check('raw JSON import decodes', fromJson.resume.basics.email === 'taylor@example.com')
const fromBackup = parseImportValue(JSON.stringify(buildBackup(sampleResume)))
check('backup wrapper import works', fromBackup.resume.basics.fullName === sampleResume.basics.fullName)
check('invalid payload is rejected', throws(() => parseImportValue('%%%not-json%%%')))
check('payload without a resume is rejected', throws(() => parseImportValue('{"nope":true}')))
check('empty payload is rejected', throws(() => parseImportValue('   ')))
const params = readEditorParams('?import=abc&template=modern&export=pdf')
check('url: import value is read', params.importValue === 'abc')
check('url: template is read', params.templateId === 'modern')
check('url: export=pdf is a request', params.exportPdf)
check('url: data= is an alias for import', readEditorParams('?data=%7B%7D').importValue === '{}')
check('url: bare export flag counts', readEditorParams('?export').exportPdf)
check('url: export=false opts out', !readEditorParams('?export=false').exportPdf)
check('url: download=true counts', readEditorParams('?download=true').exportPdf)
check('url: no export flag by default', !readEditorParams('').exportPdf)

console.log('render api document')
const rawResume = {
  basics: { fullName: 'Taylor Agent', email: 'taylor@example.com' },
  summary: 'Automation engineer.',
  experience: [{ role: 'Engineer', company: 'Test Co', bullets: ['Shipped a headless pipeline.'] }],
}
const apiDocument = readRenderRequest({ resume: rawResume })
check('api: builds a page', apiDocument.html.includes('class="page"'))
check('api: includes the resume content', apiDocument.html.includes('Taylor Agent'))
check('api: defaults to classic', apiDocument.templateId === 'classic')
check(
  'document title falls back to the full name',
  resumeDocumentTitle(parseResume({ basics: { fullName: 'Taylor Agent' } })) === 'Taylor Agent — Resume',
)
check('api: filename falls back to the full name', apiDocument.filename === 'Taylor Agent Resume')
check('api: template defaults are applied', apiDocument.html.includes('--accent:#1f2937'))
const modernDocument = readRenderRequest({ resume: handoffResume, templateId: 'modern' })
check('api: templateId override wins', modernDocument.templateId === 'modern')
check('api: override applies template defaults', modernDocument.html.includes('--accent:#4f46e5'))
const bareDocument = readRenderRequest(handoffResume)
check('api: a bare resume body works', bareDocument.html.includes('Taylor Agent'))
const themed = readRenderRequest({
  resume: handoffResume,
  theme: { fontSize: 9.5, accent: '#0f766e' },
  filename: 'Taylor Agent CV.pdf',
})
check('api: theme overrides are applied', themed.html.includes('--fs:9.5pt') && themed.html.includes('--accent:#0f766e'))
check('api: filename override is sanitised', themed.filename === 'Taylor Agent CV')
const customDocument = readRenderRequest({
  resume: handoffResume,
  template: { name: 'Tiny', html: '<div class="page">{{main}}</div>', css: '.page { padding: 0 }' },
})
check('api: custom template is used', customDocument.templateId === 'custom_api')
check(
  'api: custom template renders sections',
  customDocument.html.includes('class="page"') && customDocument.html.includes('data-section="experience"'),
)
check('api: missing resume is rejected', throws(() => readRenderRequest({ nothing: true })))
check('api: non-object body is rejected', throws(() => readRenderRequest('nope')))
check('api: template without placeholders is rejected', throws(() =>
  readRenderRequest({ resume: handoffResume, template: { html: '<div></div>', css: 'x' } }),
))
check('api: out-of-range theme is rejected', throws(() =>
  readRenderRequest({ resume: handoffResume, theme: { fontSize: 40 } }),
))

console.log('deployment routing')
// The SPA fallback must not match /api/* — a catch-all rewrite makes Vercel
// answer `POST /api/pdf` with the static index.html, which it rejects as 405.
const vercelConfig = JSON.parse(await Bun.file(new URL('../vercel.json', import.meta.url)).text()) as {
  rewrites?: Array<{ source?: string; destination?: string }>
}
const spaRewrite = vercelConfig.rewrites?.find((rewrite) => rewrite.destination === '/index.html')
check('vercel: SPA fallback is configured', Boolean(spaRewrite?.source))
const spaSource = String(spaRewrite?.source ?? '')
const spaMatches = (pathname: string) => new RegExp(`^${spaSource}$`).test(pathname)
check('vercel: SPA fallback serves app routes', spaMatches('/editor') && spaMatches('/'))
check(
  'vercel: SPA fallback leaves /api alone',
  !spaMatches('/api/pdf') && !spaMatches('/api/health') && !spaMatches('/api/ai/extract'),
)

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll checks passed.')
