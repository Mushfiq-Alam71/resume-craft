import type { ResumeTemplate } from './types'

/**
 * Compact: built for dense engineering resumes that must fit one page.
 * Monospace metadata, section rules that stretch, very tight vertical rhythm.
 */
export const compactTemplate: ResumeTemplate = {
  id: 'compact',
  name: 'Compact Tech',
  blurb: 'Dense one-pager with mono metadata and stretched section rules.',
  builtIn: true,
  hasSidebar: false,
  defaults: { font: 'inter', fontSize: 9.5, lineHeight: 1.38, accent: '#0f766e', margin: 12 },
  html: `<div class="page">
  {{header}}
  <main class="main">{{main}}{{footer}}</main>
</div>`,
  css: `
.page { padding: var(--page-pad); }
.resume-header { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--fs); padding-bottom: calc(var(--fs) * 0.6); border-bottom: 2px solid var(--accent); margin-bottom: calc(var(--fs) * 0.9); }
.resume-header .name { font-size: calc(var(--fs) * 1.95); font-weight: 750; letter-spacing: -0.025em; }
.resume-header .headline { font-family: var(--font); font-size: calc(var(--fs) * 1); color: var(--accent); font-weight: 600; margin-top: calc(var(--fs) * 0.1); }
.resume-header .contacts { display: grid; grid-template-columns: auto auto; gap: calc(var(--fs) * 0.1) calc(var(--fs) * 0.7); justify-content: end; font-size: calc(var(--fs) * 0.84); font-family: var(--font); color: #374151; }
.resume-header .contact { justify-content: flex-end; }
.sec + .sec { margin-top: calc(var(--fs) * 0.8); }
.sec-title { display: flex; align-items: center; gap: calc(var(--fs) * 0.5); font-size: calc(var(--fs) * 0.8); letter-spacing: 0.13em; color: var(--accent); margin-bottom: calc(var(--fs) * 0.35); }
.sec-title::after { content: ''; flex: 1; height: 1px; background: #d1d5db; }
.entry + .entry { margin-top: calc(var(--fs) * 0.45); }
.entry-head { gap: calc(var(--fs) * 1.2); }
.entry-title { font-weight: 650; }
.entry-org::before { content: ' @ '; color: var(--accent); }
.entry-meta { font-size: calc(var(--fs) * 0.84); color: #4b5563; font-variant-numeric: tabular-nums; }
.entry-location { color: #6b7280; }
.bullets { margin-top: calc(var(--fs) * 0.12); }
.bullets li { padding-left: calc(var(--fs) * 0.95); }
.bullets li + li { margin-top: calc(var(--fs) * 0.08); }
.bullets li::before { content: '›'; color: var(--accent); font-weight: 700; }
.skill-group { display: grid; grid-template-columns: 34mm 1fr; gap: calc(var(--fs) * 0.5); align-items: baseline; }
.skill-group + .skill-group { margin-top: calc(var(--fs) * 0.12); }
.skill-group-label { font-weight: 600; font-size: calc(var(--fs) * 0.9); color: #111827; }
.chip { font-size: calc(var(--fs) * 0.9); }
.chips { display: inline-flex; flex-wrap: wrap; }
.cert-list, .lang-list { gap: calc(var(--fs) * 0.12); }
.lang-list { flex-direction: row; flex-wrap: wrap; gap: calc(var(--fs) * 0.35) calc(var(--fs) * 1.1); }
.chips-inline { margin-left: 0; }
.projects .entry { break-inside: avoid; }
`,
}
