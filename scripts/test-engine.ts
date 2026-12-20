// Sanity checks for the rendering pipeline. Run with `bun run test:engine`.
import { buildResumeDocument, buildSectionBuckets, renderSection } from '../src/lib/render'
import { parseResume } from '../src/lib/schema'
import { sampleResume } from '../src/lib/sample'
import { mergeResume, adoptContent } from '../src/lib/merge'
import { buildBackup, readBackup } from '../src/lib/backup'
import { classicTemplate } from '../src/templates/classic'
import { modernTemplate } from '../src/templates/modern'
import { compactTemplate } from '../src/templates/compact'
import { builtInTemplates } from '../src/templates'
import { applyTemplate } from '../src/lib/apply-template'

let failures = 0

function check(name: string, condition: boolean) {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    failures++
    console.error(`  FAIL ${name}`)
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
check('other templates still print raw social urls', socialBuild(limeTemplate).includes('>linkedin.com/in/alexmorgan-with-a-really-long-profile-handle-1234567890</a>'))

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

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll checks passed.')
