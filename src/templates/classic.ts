import type { ResumeTemplate } from './types'

/**
 * Classic: centred header, one column, hairline section rules.
 * Deliberately boring in structure — this is the one that survives every ATS.
 */
export const classicTemplate: ResumeTemplate = {
  id: 'classic',
  name: 'Classic ATS',
  blurb: 'One column, hairline rules, zero tricks. The safest bet for automated screens.',
  builtIn: true,
  hasSidebar: false,
  defaults: { font: 'serif', fontSize: 10.5, lineHeight: 1.42, accent: '#1f2937', margin: 15 },
  html: `<div class="page">
  {{header}}
  <main class="main">{{main}}{{footer}}</main>
</div>`,
  css: `
.page { padding: calc(var(--page-pad) * 0.92) calc(var(--page-pad) * 1.2); }
.resume-header { text-align: center; padding-bottom: calc(var(--fs) * 0.75); border-bottom: 1.5px solid #111827; }
.resume-header .name { font-size: calc(var(--fs) * 2.2); letter-spacing: 0.01em; }
.resume-header .headline { font-size: calc(var(--fs) * 1.05); font-style: italic; color: #374151; }
.resume-header .contacts { justify-content: center; gap: calc(var(--fs) * 0.18) calc(var(--fs) * 0.85); font-size: calc(var(--fs) * 0.9); }
.resume-header .contact { display: inline-flex; align-items: center; gap: calc(var(--fs) * 0.4); }
.sec { margin-top: calc(var(--fs) * 1.1); }
.sec-title { font-size: calc(var(--fs) * 0.86); letter-spacing: 0.16em; color: #111827; border-bottom: 1px solid #d1d5db; padding-bottom: calc(var(--fs) * 0.22); margin-bottom: calc(var(--fs) * 0.5); }
.entry-title { font-weight: 700; }
.entry-org { font-style: italic; color: #374151; }
.entry-org::before { content: ', '; }
.entry-head { gap: calc(var(--fs) * 1.6); }
.entry-meta { font-size: calc(var(--fs) * 0.9); color: #4b5563; font-variant-numeric: tabular-nums; }
.entry-location { color: #6b7280; }
.bullets li::before { content: '•'; color: #6b7280; }
.bullets li { padding-left: calc(var(--fs) * 1.1); }
.sec-summary .summary { color: #1f2937; }
.skill-group { display: block; }
.skill-group-label { display: inline; margin-right: calc(var(--fs) * 0.4); }
.chips { display: inline; }
.chip { display: inline; }
.chip::after { content: ', '; }
.chip:last-child::after { content: ''; }
.skill-group + .skill-group { margin-top: calc(var(--fs) * 0.18); }
`,
}
