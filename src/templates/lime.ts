import type { ResumeTemplate } from './types'

/**
 * Lime Modern: a bold portfolio-style header with a photo well, a lime band that
 * bleeds off the left edge, a summary marked by a lime rule, and a two-column
 * body (skills, timeline education and certifications left; experience right).
 * The header photo is a neutral placeholder — add a photo in Basics to replace it.
 */
export const limeTemplate: ResumeTemplate = {
  id: 'lime',
  name: 'Lime Modern',
  blurb: 'Contemporary portfolio feel with a lime banner, photo well and milestone timeline.',
  builtIn: true,
  hasSidebar: true,
  supportsPhoto: true,
  defaults: { font: 'montserrat', fontSize: 10, lineHeight: 1.25, accent: '#b6df1f', margin: 12 },
  sidebarDefaults: ['skills', 'education', 'certifications', 'languages'],
  html: `<div class="page">
  {{header}}
  {{summary}}
  <div class="columns">
    <aside class="sidebar">{{sidebar}}</aside>
    <div class="main">{{main}}{{footer}}</div>
  </div>
</div>`,
  css: `
.page {
  padding: var(--page-pad);
  color: #111111;
  background: #ffffff;
}

/* ---------- Header ---------- */
.resume-header {
  position: relative;
  display: block;
  min-height: 57.2mm;
  margin: 0;
  padding-left: 57mm;
}
/* Lime band, full bleed on the left, flush with the right margin */
.resume-header::after {
  content: '';
  position: absolute;
  left: calc(var(--page-pad) * -1);
  right: 0;
  top: 35.3mm;
  height: 12.3mm;
  background: var(--accent);
  z-index: 0;
}
/* Photo well placeholder (replaced by the real photo when one is set) */
.resume-header::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  width: 47.6mm;
  height: 57.2mm;
  z-index: 1;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'%3E%3Ccircle cx='60' cy='46' r='25' fill='%23a6a6a6'/%3E%3Cpath d='M8 140c2-38 24-54 52-54s50 16 52 54Z' fill='%239c9c9c'/%3E%3C/svg%3E") center bottom / 82% auto no-repeat,
    linear-gradient(155deg, #f2f2f2 0%, #dadada 55%, #c4c4c4 100%);
}
.resume-header:has(.header-top)::before { display: none; }
.resume-header .header-top { display: contents; }
.resume-header .header-photo-wrap { display: contents; }
.resume-header .header-photo {
  position: absolute;
  left: 0;
  top: 0;
  width: 47.6mm;
  height: 57.2mm;
  object-fit: cover;
  border-radius: 0;
  z-index: 1;
}
.resume-header .header-main { position: relative; z-index: 2; padding-top: 20.5mm; }
.resume-header .name {
  font-size: calc(var(--fs) * 3.5);
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.015em;
  text-transform: uppercase;
  color: #000000;
}
.resume-header .headline {
  margin-top: 7.1mm;
  font-size: calc(var(--fs) * 1.2);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: #000000;
}
.resume-header .contacts {
  position: relative;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0;
  margin-top: 6.1mm;
  font-size: 1em;
  line-height: 1.3;
  color: #111111;
}
.resume-header .contact { display: inline; white-space: nowrap; }
.resume-header .contact:nth-child(n + 4) { display: none; }
.resume-header .contact:nth-child(1)::before { content: 'e: '; font-weight: 700; }
.resume-header .contact:nth-child(2)::before { content: 'p: '; font-weight: 700; margin-left: 0; }
.resume-header .contact + .contact {
  margin-left: calc(var(--fs) * 0.55);
  padding-left: calc(var(--fs) * 0.55);
  border-left: 1.2px solid #444444;
}
.resume-header .contact a { color: inherit; }

/* ---------- Summary (lime rule, no heading) ---------- */
.sec-summary {
  position: relative;
  margin: 9.6mm 0 0;
  padding-left: 8.8mm;
}
.sec-summary .sec-title { display: none; }
.sec-summary::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.2em;
  bottom: 0.3em;
  width: 2.8mm;
  background: var(--accent);
}
.sec-summary .summary { font-size: 1em; line-height: 1.2; color: #111111; }

/* ---------- Columns ---------- */
.columns {
  display: grid;
  grid-template-columns: 76mm minmax(0, 1fr);
  column-gap: 8mm;
  align-items: start;
  margin-top: 11.4mm;
}
.main,
.sidebar { min-width: 0; }

/* ---------- Section headings ---------- */
.sec-title {
  margin-bottom: calc(var(--fs) * 1.38);
  font-size: calc(var(--fs) * 1.4);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: #000000;
  break-after: avoid;
}

/* ---------- Sidebar: Skills ---------- */
.sidebar { display: flex; flex-direction: column; }
.sidebar > .sec { margin-top: 0; }
.sidebar > .sec-skills { order: 1; }
.sidebar > .sec-education { order: 2; margin-top: calc(var(--fs) * 2.9); }
.sidebar > .sec-certifications { order: 3; margin-top: calc(var(--fs) * 2.8); }
.sidebar > .sec-languages { order: 4; margin-top: calc(var(--fs) * 2.8); }
.sidebar > .sec-custom-item { order: 5; margin-top: calc(var(--fs) * 2.8); }

.sidebar .skill-group { display: block; }
.sidebar .skill-group + .skill-group { margin-top: calc(var(--fs) * 2.25); }
.sidebar .skill-group-label {
  display: block;
  margin-bottom: 0;
  font-size: 1em;
  font-weight: 700;
  line-height: 1.6;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: #111111;
  white-space: normal;
}
.sidebar .chips { display: flex; flex-direction: column; gap: 0; }
.sidebar .chip {
  position: relative;
  padding-left: calc(var(--fs) * 0.9);
  font-size: 1em;
  line-height: 1.6;
  color: #111111;
}
.sidebar .chip::before { content: '•'; position: absolute; left: 0; line-height: inherit; }
.sidebar .chip::after { content: ''; }

/* ---------- Sidebar: Education timeline ---------- */
.sidebar .sec-education .sec-body { position: relative; }
.sidebar .sec-education .sec-body::before {
  content: '';
  position: absolute;
  left: 0.7mm;
  top: 0.5em;
  bottom: 0.2em;
  width: 1.6px;
  background: #111111;
}
.sidebar .sec-education .entry {
  position: relative;
  display: flex;
  flex-direction: column;
  padding-left: 8.8mm;
  line-height: 1.2;
}
.sidebar .sec-education .entry + .entry { margin-top: calc(var(--fs) * 2.2); }
.sidebar .sec-education .entry::before {
  content: '';
  position: absolute;
  left: calc(0.7mm - 2mm);
  top: calc(0.5em - 2mm);
  width: 4mm;
  height: 4mm;
  border-radius: 50%;
  background: var(--accent);
}
.sidebar .sec-education .entry-head,
.sidebar .sec-education .entry-headline,
.sidebar .sec-education .entry-meta { display: contents; text-align: left; }
.sidebar .sec-education .dates {
  order: 1;
  font-size: 1em;
  font-weight: 400;
  line-height: 1.2;
  text-align: left;
  white-space: normal;
  color: #111111;
}
.sidebar .sec-education .entry-title {
  order: 2;
  font-weight: 700;
  line-height: 1.2;
  text-transform: uppercase;
  color: #000000;
}
.sidebar .sec-education .entry-org {
  order: 3;
  font-weight: 400;
  line-height: 1.2;
  text-transform: none;
  color: #111111;
}
.sidebar .sec-education .entry-org::before { content: ''; margin: 0; }
.sidebar .sec-education .entry-body { order: 4; margin-top: 0; line-height: 1.2; color: #111111; }
.sidebar .sec-education .entry-location { order: 5; line-height: 1.2; color: #111111; }
.sidebar .sec-education .entry-location::before { content: ''; margin: 0; }

/* ---------- Sidebar: Certifications ---------- */
.sidebar .sec-certifications .cert-list { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.9); }
.sidebar .sec-certifications .cert { display: block; line-height: 1.5; color: #111111; }
.sidebar .sec-certifications .cert-main { display: contents; }
.sidebar .sec-certifications .cert-name { display: block; font-weight: 700; color: #000000; }
.sidebar .sec-certifications .cert-issuer { display: inline; color: #111111; }
.sidebar .sec-certifications .cert-issuer::before { content: ''; margin: 0; }
.sidebar .sec-certifications .dates { display: inline; font-size: 1em; font-weight: 400; color: #111111; }
.sidebar .sec-certifications .cert .dates::before { content: ' | '; }

/* ---------- Sidebar: Languages & custom ---------- */
.sidebar .sec-languages .lang-list { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.35); }
.sidebar .sec-languages .lang { display: block; line-height: 1.5; color: #111111; }
.sidebar .sec-languages .lang-level { color: #111111; }
.sidebar .sec-languages .lang-level::before { content: ' — '; margin: 0; color: inherit; }
.sidebar .sec-custom-item .entry-body { line-height: 1.5; color: #111111; }

/* ---------- Main: Experience ---------- */
.main .sec + .sec { margin-top: calc(var(--fs) * 2.8); }
.main .sec-experience .entry + .entry { margin-top: calc(var(--fs) * 2.55); }
.main .entry-head {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr);
  justify-content: start;
  align-items: baseline;
  column-gap: 0;
  row-gap: 0;
}
.main .entry-headline,
.main .entry-meta { display: contents; }
.main .dates {
  grid-column: 1 / -1;
  grid-row: 1;
  font-size: 1em;
  font-weight: 400;
  line-height: 1.2;
  text-align: left;
  white-space: normal;
  color: #111111;
}
.main .entry-title {
  grid-column: 1 / -1;
  grid-row: 2;
  margin-top: calc(var(--fs) * 0.45);
  font-size: calc(var(--fs) * 1.2);
  font-weight: 700;
  line-height: 1.2;
  color: #000000;
}
.main .entry-org {
  grid-column: 1;
  grid-row: 3;
  margin-top: calc(var(--fs) * 0.42);
  line-height: 1.2;
  color: #111111;
}
.main .entry-org::before { content: ''; margin: 0; }
.main .entry-location {
  grid-column: 2;
  grid-row: 3;
  margin-top: calc(var(--fs) * 0.42);
  line-height: 1.2;
  color: #111111;
}
.main .entry-location::before { content: '|'; margin: 0 calc(var(--fs) * 0.42); color: #9a9a9a; }
.main .entry-body { margin-top: calc(var(--fs) * 0.55); line-height: 1.45; color: #111111; }
.main .bullets { margin-top: calc(var(--fs) * 1.9); }
.main .entry-body + .bullets { margin-top: calc(var(--fs) * 0.55); }
.main .bullets li { padding-left: calc(var(--fs) * 0.8); line-height: 1.2; color: #111111; }
.main .bullets li::before { left: 0; line-height: inherit; color: #111111; }
.main .bullets li + li { margin-top: calc(var(--fs) * 0.8); }
.main .sec-experience .bullets li + li { margin-top: calc(var(--fs) * 0.8); }

/* ---------- Main: Projects & custom ---------- */
.main .sec-projects .entry + .entry { margin-top: calc(var(--fs) * 1.5); }
.main .sec-projects .entry-head { display: block; }
.main .sec-projects .entry-headline,
.main .sec-projects .entry-meta { display: block; }
.main .sec-projects .entry-title { margin-top: 0; font-size: 1.08em; }
.main .entry-url { font-size: 0.95em; color: #111111; }
.main .chips-inline {
  display: inline-flex;
  gap: 0 calc(var(--fs) * 0.3);
  margin-left: calc(var(--fs) * 0.4);
}
.main .chips-inline .chip { padding-left: 0; font-size: 0.9em; line-height: 1.2; }
.main .chips-inline .chip::before { content: ''; }
.main .sec-projects .entry-body,
.main .sec-projects .bullets { margin-top: calc(var(--fs) * 0.4); }
.main .sec-custom-item .entry-body { line-height: 1.5; color: #111111; }
`,
}
