import type { ResumeTemplate } from './types'

/**
 * Cobalt Executive: oversized stacked name, a "Contact" block opposite it,
 * a full-width About paragraph, then a 60/40 split (Experience left, Education
 * and Skills right). Two-tone cobalt corner shards frame the page.
 */
export const cobaltTemplate: ResumeTemplate = {
  id: 'cobalt',
  name: 'Cobalt Executive',
  blurb: 'Bold stacked headline, two-tone cobalt corner shards and an editorial two-column split.',
  builtIn: true,
  hasSidebar: true,
  supportsPhoto: true,
  shortSocialLinks: true,
  defaults: { font: 'poppins', fontSize: 10.5, lineHeight: 1.25, accent: '#1818ee', margin: 8 },
  sectionLabels: { summary: 'About' },
  sidebarDefaults: ['education', 'skills', 'certifications', 'languages', 'custom'],
  html: `<div class="page">
  {{header}}
  {{summary}}
  <div class="columns">
    <div class="main">{{main}}{{footer}}</div>
    <aside class="sidebar">{{sidebar}}</aside>
  </div>
</div>`,
  css: `
.page {
  padding: calc(var(--page-pad) * 2.1) var(--page-pad) calc(var(--page-pad) * 1.6);
  color: #000000;
  background: #ffffff;
  isolation: isolate;
  --shard-navy: color-mix(in srgb, var(--accent) 58%, #000000);
}
.page::before,
.page::after,
.resume-header::before,
.resume-header::after {
  content: '';
  position: absolute;
  pointer-events: none;
}
.page::before { left: 0; top: 0; width: 10.6mm; height: 14.3mm; background: var(--accent); clip-path: polygon(0 0, 100% 0, 0 100%); z-index: -2; }
.page::after { right: 0; bottom: 0; width: 53.4mm; height: 59.9mm; background: var(--accent); clip-path: polygon(100% 0, 0 100%, 100% 100%); z-index: -2; }
.resume-header::before { left: 0; top: 0; width: 74.6mm; height: 8.7mm; background: var(--shard-navy); clip-path: polygon(0 0, 100% 0, 0 100%); z-index: -1; }
.resume-header::after { right: 0; bottom: 0; width: 67.7mm; height: 27.5mm; background: var(--shard-navy); clip-path: polygon(100% 0, 0 100%, 100% 100%); z-index: -1; }

.resume-header { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 10mm; align-items: start; margin-bottom: calc(var(--fs) * 1.7); }
.resume-header .header-main { min-width: 0; }
.resume-header .header-top { display: flex; align-items: center; gap: 6mm; }
/* Portrait-sized like Lime Modern (36 × 43 mm), framed by a navy border and white mat. */
.resume-header .header-photo-wrap { position: relative; flex: 0 0 auto; width: 36mm; height: 43mm; border: 0.6mm solid var(--shard-navy); background: #ffffff; overflow: hidden; }
.resume-header .header-photo { position: static; inset: auto; display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
.resume-header .name { max-width: 108mm; font-size: calc(var(--fs) * 4.9); font-weight: 700; line-height: 0.9; letter-spacing: -0.01em; text-transform: uppercase; color: #000000; }
.resume-header .headline { margin-top: calc(var(--fs) * 0.55); font-size: calc(var(--fs) * 1.25); font-weight: 500; line-height: 1.2; color: #000000; }
.resume-header .contacts { display: block; min-width: 46mm; max-width: 72mm; margin-top: 0; padding-top: calc(var(--fs) * 0.12); font-size: calc(var(--fs) * 1.05); line-height: 1.25; color: #000000; }
.resume-header .contacts::before { content: 'Contact'; display: block; margin-bottom: calc(var(--fs) * 0.49); font-size: calc(var(--fs) * 1.87); font-weight: 500; line-height: 1.1; }
.resume-header .contact { display: block; overflow-wrap: anywhere; }
.resume-header .contact + .contact { margin-top: calc(var(--fs) * 0.14); }
.resume-header .contact a { color: inherit; }
.resume-header .contact a[title]:hover { text-decoration: underline; text-underline-offset: 2px; }
/* Social profiles: "LinkedIn · GitHub" on one row, each linked to its URL. */
.resume-header .contact-social { display: inline-block; }
.resume-header .contact-social + .contact-social { margin-top: 0; }
.resume-header .contact-social + .contact-social::before { content: '·'; margin: 0 calc(var(--fs) * 0.4); }

.sec-title { margin-bottom: calc(var(--fs) * 0.72); font-size: calc(var(--fs) * 1.87); font-weight: 500; line-height: 1.15; letter-spacing: -0.005em; text-transform: none; color: #000000; }
.sec-body > * + * { margin-top: calc(var(--fs) * 0.5); }
.sec-summary { margin-top: 0; margin-bottom: calc(var(--fs) * 1.6); }
.sec-summary .summary { line-height: var(--lh); }

.columns { display: grid; grid-template-columns: 105mm minmax(0, 1fr); column-gap: 4.5mm; align-items: start; }
.main { min-width: 0; }
.sidebar { min-width: 0; display: flex; flex-direction: column; }
.sidebar > .sec-education { order: 1; }
.sidebar > .sec-skills { order: 2; }
.sidebar > .sec-certifications { order: 3; }
.sidebar > .sec-languages { order: 4; }
.sidebar > .sec-custom-item { order: 5; }
.sidebar > .sec { margin-top: 0; }
.sidebar > .sec + .sec { margin-top: calc(var(--fs) * 3.4); }

.sec-title { break-after: avoid; }
.entry + .entry { margin-top: calc(var(--fs) * 1.55); }
.entry-head { display: block; }
.entry-headline { display: block; }
.entry-title { display: block; font-weight: 700; line-height: 1.25; color: #000000; }
.entry-org { display: block; font-weight: 400; line-height: 1.25; color: #000000; }
.entry-org::before { content: ''; margin: 0; }
.entry-meta { display: block; text-align: left; white-space: normal; margin-top: 0; font-size: 1em; color: #000000; }
.dates { font-weight: 700; }
.entry-location { color: #000000; }
.entry-location::before { content: ' · '; margin: 0; color: #000000; }
.entry-body { margin-top: calc(var(--fs) * 0.15); color: #000000; line-height: 1.25; }

.bullets { margin-top: calc(var(--fs) * 0.15); }
.bullets li { padding-left: calc(var(--fs) * 0.9); line-height: 1.25; color: #000000; }
.bullets li::before { left: 0; content: '•'; color: #000000; font-size: 1em; line-height: inherit; }
.main .bullets li + li { margin-top: calc(var(--fs) * 1.05); }
.sidebar .bullets li + li { margin-top: 0; }

/* Right column: education keeps dates in regular weight */
.sec-education .dates { font-weight: 400; }
.sec-education .entry + .entry { margin-top: calc(var(--fs) * 1.15); }

/* Skills as a simple bullet column */
.skill-group { display: block; }
.skill-group + .skill-group { margin-top: calc(var(--fs) * 0.75); }
.skill-group-label { display: block; margin-bottom: calc(var(--fs) * 0.05); font-weight: 600; line-height: 1.25; }
.sidebar .chips { display: flex; flex-direction: column; gap: 0; }
.sidebar .chip { position: relative; padding-left: calc(var(--fs) * 0.9); font-size: 1em; line-height: 1.25; color: #000000; }
.sidebar .chip::before { content: '•'; position: absolute; left: 0; line-height: inherit; }
.sidebar .chip::after { content: ''; }

/* Certifications as bullet rows: Name – Issuer · Date */
.sec-certifications .cert-list { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.1); }
.sec-certifications .cert { display: block; position: relative; padding-left: calc(var(--fs) * 0.9); line-height: 1.25; }
.sec-certifications .cert::before { content: '•'; position: absolute; left: 0; }
.sec-certifications .cert-main { display: inline; }
.sec-certifications .cert-issuer { color: inherit; }
.sec-certifications .cert-issuer::before { content: ' – '; margin: 0; color: inherit; }
.sec-certifications .dates { font-weight: 400; }
.sec-certifications .cert .dates::before { content: ' – '; }

/* Languages as bullet rows */
.sec-languages .lang-list { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.1); }
.sec-languages .lang { display: block; position: relative; padding-left: calc(var(--fs) * 0.9); line-height: 1.25; }
.sec-languages .lang::before { content: '•'; position: absolute; left: 0; }
.sec-languages .lang-level { color: inherit; }
.sec-languages .lang-level::before { content: ' – '; margin: 0; color: inherit; }

/* Projects in the main column */
.chips-inline { display: inline-flex; gap: 0 calc(var(--fs) * 0.35); margin-left: calc(var(--fs) * 0.4); vertical-align: baseline; }
.chips-inline .chip { display: inline; font-size: 0.92em; }
.chips-inline .chip::after { content: ','; }
.chips-inline .chip:last-child::after { content: ''; }
.main .entry-url { color: #000000; font-weight: 400; }

/* Custom sections (e.g. References) */
.sec-custom-item .entry-body { margin-top: 0; }
`,
}
