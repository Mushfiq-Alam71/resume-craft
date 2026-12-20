import type { ResumeTemplate } from './types'

/**
 * Modern: full-bleed accent header, tinted sidebar column that keeps running
 * down the page (gradient sits on .page, not on the column, so it survives
 * page breaks in print), comfortable line lengths in the main column.
 */
export const modernTemplate: ResumeTemplate = {
  id: 'modern',
  name: 'Modern Sidebar',
  blurb: 'Accent header with a tinted side column for skills, languages and awards.',
  builtIn: true,
  hasSidebar: true,
  defaults: { font: 'inter', fontSize: 10.5, lineHeight: 1.5, accent: '#4f46e5', margin: 13 },
  html: `<div class="page">
  {{header}}
  <div class="columns">
    <aside class="sidebar">{{sidebar}}</aside>
    <div class="main">{{main}}{{footer}}</div>
  </div>
</div>`,
  css: `
.page {
  padding: 0;
  --side-w: 64mm;
  background:
    linear-gradient(to right,
      color-mix(in srgb, var(--accent) 8%, #ffffff) 0 var(--side-w),
      #ffffff var(--side-w) 100%);
}
.resume-header {
  margin: 0;
  padding: calc(var(--page-pad) * 0.95) calc(var(--page-pad) * 1.05) calc(var(--page-pad) * 0.6);
  background: var(--accent);
  color: #fff;
}
.resume-header .name { color: #fff; font-size: calc(var(--fs) * 2.15); letter-spacing: -0.02em; }
.resume-header .headline { color: rgb(255 255 255 / 0.82); font-size: calc(var(--fs) * 1.05); margin-top: calc(var(--fs) * 0.25); }
.resume-header .contacts { color: rgb(255 255 255 / 0.9); margin-top: calc(var(--fs) * 0.65); font-size: calc(var(--fs) * 0.9); }
.resume-header .contact + .contact::before { content: '·'; margin-right: calc(var(--fs) * 0.5); color: rgb(255 255 255 / 0.45); }
.columns { display: flex; align-items: flex-start; }
.sidebar { width: var(--side-w); flex: 0 0 var(--side-w); padding: calc(var(--page-pad) * 0.7) 6mm calc(var(--page-pad) * 0.9) calc(var(--page-pad) * 1.05); }
.main { flex: 1; min-width: 0; padding: calc(var(--page-pad) * 0.7) calc(var(--page-pad) * 1.05) var(--page-pad) 7mm; }
.sidebar .sec-title {
  font-size: calc(var(--fs) * 0.8);
  letter-spacing: 0.13em;
  color: var(--accent);
  margin-bottom: calc(var(--fs) * 0.4);
}
.sidebar .sec-body { color: #1f2937; }
.sidebar .chips { display: flex; flex-direction: column; gap: calc(var(--fs) * 0.18); }
.sidebar .chip::after { content: ''; }
.sidebar .chip { font-size: calc(var(--fs) * 0.92); }
.sidebar .skill-group { display: block; }
.sidebar .skill-group-label { display: block; font-size: calc(var(--fs) * 0.85); color: #6b7280; font-weight: 600; margin-bottom: calc(var(--fs) * 0.15); }
.sidebar .skill-group + .skill-group { margin-top: calc(var(--fs) * 0.55); }
.sidebar .lang-list, .sidebar .cert-list { gap: calc(var(--fs) * 0.3); }
.sidebar .cert, .sidebar .lang { display: block; }
.sidebar .cert-main { display: block; }
.sidebar .cert-issuer, .sidebar .lang-level { display: block; font-size: calc(var(--fs) * 0.86); }
.sidebar .cert-issuer::before, .sidebar .lang-level::before { content: ''; margin: 0; }
.sidebar .entry-head { display: block; }
.sidebar .entry-meta { text-align: left; }
.sidebar .sec + .sec { margin-top: calc(var(--fs) * 1.1); }
.main .sec-title {
  font-size: calc(var(--fs) * 0.88);
  letter-spacing: 0.14em;
  color: var(--accent);
  display: flex;
  align-items: center;
  gap: calc(var(--fs) * 0.55);
}
.main .sec-title::after { content: ''; flex: 1; height: 1px; background: color-mix(in srgb, var(--accent) 22%, #ffffff); }
.main .sec + .sec { margin-top: calc(var(--fs) * 1.15); }
.main .entry-title { color: #0f172a; }
.main .entry-org::before { content: ' · '; }
.bullets li::before { color: var(--accent); }
.entry-head { align-items: flex-start; }
.entry-meta { padding-top: calc(var(--fs) * 0.08); }
`,
}
