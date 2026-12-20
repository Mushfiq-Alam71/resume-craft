// Generates fixtures/test-resume.pdf — a real PDF with a selectable text layer,
// used to verify the import pipeline end to end.
import { mkdirSync, writeFileSync } from 'node:fs'

const lines = [
  'Alex Morgan',
  'Senior Frontend Engineer',
  'alex.morgan@hey.com | +1 (415) 555-0148 | San Francisco, CA',
  'alexmorgan.dev | linkedin.com/in/alexmorgan | github.com/alexmorgan',
  '',
  'SUMMARY',
  'Frontend engineer with 8 years building products used by millions. Focused on',
  'performance budgets, accessible interfaces and maintainable design systems.',
  '',
  'EXPERIENCE',
  'Senior Frontend Engineer, Linear — Remote — Mar 2022 to Present',
  '• Led the rebuild of the issue board renderer, cutting interaction latency from',
  '  180 ms to 40 ms at 5,000 issues.',
  '• Designed the component primitives behind the 2023 redesign, adopted by 40+',
  '  engineers across 3 product areas.',
  '• Introduced a visual regression suite that catches 92% of styling bugs.',
  '',
  'Frontend Engineer, Stripe — San Francisco, CA — Aug 2019 to Feb 2022',
  '• Owned the checkout UI used by 1.2M merchants and improved conversion 4.1%.',
  '• Mentored 4 engineers through their first production launches.',
  '',
  'Software Engineer, PostHog — Remote — Jun 2017 to Jul 2019',
  '• Shipped the first version of session replay, from prototype to 800 teams.',
  '',
  'EDUCATION',
  'University of Washington — B.S. Computer Science — Sep 2013 to Jun 2017',
  '',
  'SKILLS',
  'Languages: TypeScript, JavaScript, Rust, SQL',
  'Frameworks: React, Next.js, Vite, Tailwind CSS, Playwright',
  '',
  'LANGUAGES',
  'English (Native), Spanish (Professional)',
]

const escape = (value) => value.replace(/([()\\])/g, '\\$1')

const content = ['BT', '/F1 11 Tf', '14 TL', '50 760 Td']
for (const line of lines) {
  content.push(`(${escape(line)}) Tj`, 'T*')
}
content.push('ET')
const stream = content.join('\n')

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
]

let pdf = '%PDF-1.4\n'
const offsets = []
for (let index = 0; index < objects.length; index++) {
  offsets.push(pdf.length)
  pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`
}

const xrefStart = pdf.length
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`

mkdirSync('fixtures', { recursive: true })
writeFileSync('fixtures/test-resume.pdf', pdf, 'latin1')
console.log(`Wrote fixtures/test-resume.pdf (${pdf.length} bytes)`)
