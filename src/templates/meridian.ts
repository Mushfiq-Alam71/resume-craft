import type { ResumeTemplate } from './types'

/**
 * Meridian Luxe: wide-tracked caps, warm charcoal on white, and a narrow left
 * rail for contact, education and skills. A dotted spine runs down the gutter
 * between the rail and the profile/experience column, and hairline rules pace
 * the sections. The summary section is labelled "Profile".
 */
export const meridianTemplate: ResumeTemplate = {
  id: 'meridian',
  name: 'Meridian Luxe',
  blurb: 'Spaced-caps luxury layout with an icon contact rail and dotted timeline spine.',
  builtIn: true,
  hasSidebar: true,
  supportsPhoto: true,
  defaults: { font: 'arimo', fontSize: 9.8, lineHeight: 1.48, accent: '#424242', margin: 11 },
  sectionLabels: { summary: 'Profile', experience: 'Work Experience' },
  sidebarDefaults: ['education', 'skills', 'certifications', 'languages'],
  html: `<div class="page">
  {{header}}
  <div class="columns">
    <aside class="sidebar">{{sidebar}}</aside>
    <div class="main">{{main}}{{footer}}</div>
  </div>
</div>`,
  css: `
.page {
  display: grid;
  grid-template-columns: 54.5mm minmax(0, 1fr);
  column-gap: 28.5mm;
  align-items: start;
  padding: calc(var(--page-pad) * 1.875) var(--page-pad) var(--page-pad);
  color: #424242;
  background: #ffffff;
}
.resume-header { display: contents; }
.resume-header .header-top { grid-column: 1 / -1; grid-row: 1; display: flex; align-items: center; gap: 8mm; min-width: 0; margin-bottom: calc(var(--fs) * 5.24); }
.resume-header .header-top .header-main { margin-bottom: 0; }
.resume-header .header-photo-wrap { width: calc(var(--fs) * 9.5); height: calc(var(--fs) * 9.5); border-radius: 50%; outline: 1.5px solid var(--accent); outline-offset: 1.2mm; }
.resume-header .header-main { grid-column: 1 / -1; grid-row: 1; min-width: 0; margin-bottom: calc(var(--fs) * 5.24); }
.resume-header .name {
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 3.5);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: 0.195em;
  text-transform: uppercase;
  color: #424242;
}
.resume-header .headline {
  margin-top: 4.5mm;
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 1.65);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #424242;
}

/* Contact block doubles as the first section of the left rail */
.resume-header .contacts {
  grid-column: 1;
  grid-row: 2;
  display: flex;
  flex-direction: column;
  flex-wrap: nowrap;
  gap: calc(var(--fs) * 0.82);
  min-width: 0;
  margin: 0;
  padding: 0 0 calc(var(--fs) * 1.7);
  border-bottom: 1.5px solid var(--accent);
  font-family: var(--font);
  font-size: 1em;
  line-height: 1.35;
  color: #424242;
  --ico-phone: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23424242' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z'/%3E%3C/svg%3E");
  --ico-mail: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23424242' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='20' height='16' x='2' y='4' rx='2'/%3E%3Cpath d='m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7'/%3E%3C/svg%3E");
  --ico-pin: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23424242' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z'/%3E%3Ccircle cx='12' cy='10' r='3'/%3E%3C/svg%3E");
  --ico-globe: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23424242' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20'/%3E%3Cpath d='M2 12h20'/%3E%3C/svg%3E");
  --ico-link: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23424242' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71'/%3E%3Cpath d='M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'/%3E%3C/svg%3E");
}
.resume-header .contacts::before {
  content: 'Contact';
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 1.33);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #424242;
  margin-bottom: 4.2mm;
}
.resume-header .contact { position: relative; order: 3; padding-left: calc(var(--fs) * 2.05); min-height: calc(var(--fs) * 1.35); }
.resume-header .contact:nth-child(1) { order: 2; }
.resume-header .contact:nth-child(2) { order: 1; }
.resume-header .contact::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.14em;
  width: 1.12em;
  height: 1.12em;
  background: center / contain no-repeat var(--ico-link);
}
.resume-header .contact:nth-child(1)::before { background-image: var(--ico-mail); }
.resume-header .contact:nth-child(2)::before { background-image: var(--ico-phone); }
.resume-header .contact:nth-child(3)::before { background-image: var(--ico-pin); }
.resume-header .contact:nth-child(4)::before { background-image: var(--ico-globe); }
.resume-header .contact a { color: inherit; }

.columns { display: contents; }
.sidebar { grid-column: 1; grid-row: 3; min-width: 0; position: relative; padding-top: 0; margin-top: -2.6mm; }
.main { grid-column: 2; grid-row: 2 / span 2; min-width: 0; position: relative; }

/* Decorative milestone spine in the gutter: a filled cap plus evenly spaced rings */
.main::before {
  content: '';
  position: absolute;
  left: -16.9mm;
  top: 44.9mm;
  width: 2.8mm;
  height: 166.6mm;
  pointer-events: none;
  background:
    radial-gradient(circle at 50% 50%, var(--accent) 0 1.3mm, transparent 1.36mm) 50% 0 / 2.6mm 2.6mm no-repeat,
    radial-gradient(circle at 50% 50%, #ffffff 0 1.02mm, var(--accent) 1.08mm 1.48mm, transparent 1.54mm) 50% -3.75mm / 2.8mm 32.5mm repeat-y,
    linear-gradient(var(--accent), var(--accent)) 50% 1.3mm / 1.3px calc(100% - 1.3mm) no-repeat;
}

/* Section headings: spaced Poppins caps */
.sec-title {
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 1.33);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #424242;
  margin-bottom: calc(var(--fs) * 1.5);
  break-after: avoid;
}
.main .sec-title { display: flex; align-items: center; gap: calc(var(--fs) * 1.1); margin-bottom: calc(var(--fs) * 1.5 + 0.9mm); }
.main .sec-title::after { content: ''; flex: 1; height: 1.5px; background: var(--accent); }
.main .sec + .sec {
  margin-top: calc(var(--fs) * 1.62);
  padding-top: calc(var(--fs) * 1.72);
  border-top: 1.5px solid var(--accent);
}
.sec-summary .summary { line-height: var(--lh); }

/* Work experience (main column) */
.main .entry + .entry { margin-top: calc(var(--fs) * 2.53); }
.main .entry-head {
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  align-items: baseline;
  column-gap: calc(var(--fs) * 0.45);
  row-gap: calc(var(--fs) * 0.62);
}
.main .entry-headline,
.main .entry-meta { display: contents; }
.main .entry-title {
  grid-column: 1 / -1;
  grid-row: 1;
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 1.06);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.19em;
  text-transform: uppercase;
  color: #424242;
}
.main .entry-org { grid-column: 1; grid-row: 2; color: #424242; }
.main .entry-org::before { content: ''; margin: 0; }
.main .entry-location { grid-column: 2; grid-row: 2; color: #424242; }
.main .entry-location::before { content: '|'; margin-right: calc(var(--fs) * 0.45); color: #424242; }
.main .dates { grid-column: 4; grid-row: 2; justify-self: end; text-align: right; font-size: 1em; font-weight: 400; color: #424242; white-space: nowrap; }
.main .entry-body { margin-top: calc(var(--fs) * 0.5); line-height: var(--lh); color: #424242; }
.main .bullets { margin-top: calc(var(--fs) * 0.55); }
.main .bullets li { padding-left: calc(var(--fs) * 0.85); line-height: var(--lh); color: #424242; }
.main .bullets li::before { left: 0; color: #424242; }
.main .bullets li + li { margin-top: 0; }

/* Sidebar rail */
.sidebar .sec + .sec {
  margin-top: calc(var(--fs) * 1.95);
  padding-top: calc(var(--fs) * 1.8);
  border-top: 1.5px solid var(--accent);
}
.sidebar .entry + .entry { margin-top: calc(var(--fs) * 1.15); }

.sidebar .sec-education .entry { display: flex; flex-direction: column; }
.sidebar .sec-education .entry-head,
.sidebar .sec-education .entry-headline,
.sidebar .sec-education .entry-meta { display: contents; text-align: left; }
.sidebar .sec-education .entry-org {
  order: 1;
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 1.06);
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.19em;
  text-transform: uppercase;
  color: #424242;
}
.sidebar .sec-education .entry-org::before { content: ''; margin: 0; }
.sidebar .sec-education .entry-title { order: 2; font-weight: 400; line-height: 1.4; color: #424242; }
.sidebar .sec-education .entry-body { order: 3; margin-top: 0; line-height: 1.4; color: #424242; }
.sidebar .sec-education .dates { order: 4; font-size: 1em; font-weight: 400; line-height: 1.4; text-align: left; white-space: normal; color: #424242; }
.sidebar .sec-education .entry-location { order: 5; line-height: 1.4; color: #424242; }
.sidebar .sec-education .entry-location::before { content: ''; margin: 0; }

.sidebar .skill-group { display: block; }
.sidebar .skill-group + .skill-group { margin-top: calc(var(--fs) * 0.7); }
.sidebar .skill-group-label {
  display: block;
  margin-bottom: calc(var(--fs) * 0.15);
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 0.86);
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #424242;
}
.sidebar .chips { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.32); }
.sidebar .chip { position: relative; padding-left: calc(var(--fs) * 0.85); font-size: 1em; line-height: 1.45; color: #424242; }
.sidebar .chip::before { content: '•'; position: absolute; left: 0; }
.sidebar .chip::after { content: ''; }

.sidebar .cert-list,
.sidebar .lang-list { gap: calc(var(--fs) * 0.45); }
.sidebar .cert,
.sidebar .lang { display: block; }
.sidebar .cert-main { display: block; }
.sidebar .cert-name {
  display: block;
  font-family: 'Poppins', var(--font);
  font-size: calc(var(--fs) * 0.95);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.sidebar .cert-issuer::before { content: ''; margin: 0; }
.sidebar .cert .dates { display: block; font-weight: 400; }
.sidebar .lang-name { font-weight: 700; }
.sidebar .lang-level { color: #424242; }
.sidebar .lang-level::before { content: '—'; margin-right: calc(var(--fs) * 0.35); color: #424242; }

/* Projects / custom sections in the main column */
.main .chips-inline { display: inline-flex; gap: 0 calc(var(--fs) * 0.35); margin-left: calc(var(--fs) * 0.4); }
.main .chips-inline .chip { padding-left: 0; font-size: 0.92em; }
.main .chips-inline .chip::before { content: ''; }
.main .entry-url { color: #424242; }
`,
}
