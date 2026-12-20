# ResumeCraft

A private, local-first resume studio. Write or import a resume once, then restyle it with real HTML/CSS templates and download a pixel-accurate, ATS-readable A4 PDF.

**Live app:** <https://YOUR-PROJECT.vercel.app><br>
**Source code:** <https://github.com/YOUR-USERNAME/ResumeCraft>

> **Before you publish this repo:** replace every `YOUR-PROJECT` and `YOUR-USERNAME` occurrence with your Vercel deployment and GitHub repository. They are the only placeholders in this file.

> **Are you an AI agent?** Read [`docs/AI_AGENT_GUIDE.md`](docs/AI_AGENT_GUIDE.md), produce one resume JSON in the documented shape, and tell the human to load it via **Settings → Your data → Restore backup**. No API key or account is needed for that path.

---

## Contents

- [What it is](#what-it-is)
- [Generate a CV as a human](#generate-a-cv-as-a-human)
- [Generate a CV with an AI agent](#generate-a-cv-with-an-ai-agent)
- [Resume JSON format](#resume-json-format)
- [Templates](#templates)
- [AI features inside the app](#ai-features-inside-the-app)
- [Run it locally](#run-it-locally)
- [Deploy it](#deploy-it)
- [Privacy and data model](#privacy-and-data-model)
- [Troubleshooting](#troubleshooting)
- [Project layout and commands](#project-layout-and-commands)
- [Contributing](#contributing)

---

## What it is

ResumeCraft is a browser-based resume editor with a real print pipeline:

- **No accounts, no database, no server-side storage.** Your resume lives in `localStorage`.
- **Your import file stays on your device.** PDF/DOCX text extraction happens client-side. Only the extracted text is sent to the AI provider you configure, and only when you click parse. Design generation sends only the rendered pages you attach.
- **Real PDFs, not screenshots.** The PDF keeps selectable, machine-readable text so applicant tracking systems can read it.
- **Templates are just HTML + CSS.** A template cannot lock your content in, and you can edit or generate your own.
- **The app works without AI.** AI is optional and only used to import an existing resume or generate a design from a screenshot/PDF.

Everything is designed to run on [Bun](https://bun.sh) 1.4+ and deploy to Vercel for free.

---

## Generate a CV as a human

### The 5-minute path

1. **Open the [live app](https://YOUR-PROJECT.vercel.app) and click Open editor** (or go straight to `/editor`). A sample resume is already loaded so the preview is never empty.
2. **Fill in Basics.** Name, target-role headline, email, phone, city, portfolio, LinkedIn, GitHub.
3. **Write or import your content.** Edit the sections directly, or use **Import** to turn an existing PDF/DOCX/TXT/MD file into structured fields.
4. **Pick a template.** Open **Templates**, preview a few, and click **Use template**. Every template is live-thumbnailed with your content.
5. **Tune the style.** Use **Style** in the editor for font, font size, line height, accent colour, page margin, and **Fit to one page**.
6. **Download the PDF.** Click **PDF** (or `Ctrl/Cmd + P`). When you run ResumeCraft locally with Chrome or Edge installed, it downloads an exact A4 copy. On Vercel, choose **Save as PDF**, paper **A4**, margins **None** in the print dialog.
7. **Back up.** **Settings → Download backup** saves the resume, style and custom templates as one JSON file. Do this before changing devices or clearing browser data.

### What to put in each section

| Section | What belongs there | Practical tips |
| --- | --- | --- |
| **Basics** | Name, target headline, email, phone, city, website, LinkedIn, GitHub | Use a role-specific headline ("Senior Backend Engineer"), not "Hard-working professional". Omit your full street address. |
| **Summary** | 2–4 sentences: who you are, years of experience, domain, two strongest proof points | Write it last. Mirror the target job's language. 40–80 words is plenty. |
| **Experience** | Reverse-chronological roles: title, company, location, start/end, 3–5 bullets each | One achievement per bullet. Start with an action verb. Include a number when you have one. |
| **Education** | School, degree, field, dates, optional details | Put it below experience once you have a few years of work history. |
| **Skills** | Grouped skills, e.g. Languages, Frameworks & Tools, Practices | Use the exact keywords from the job description where they are genuinely true. |
| **Projects** | Side projects, open source, portfolio pieces with links and stack | Great for early-career candidates and career changers. |
| **Certifications** | Certification name, issuer, date, optional URL | Skip expired or unrelated certificates. |
| **Languages** | Language and proficiency level | Useful for international roles; otherwise optional. |
| **Custom** | Awards, publications, volunteering, speaking, anything else | A custom section appears with whatever title you give it. Hide it when it adds no value. |

### Hide sections you don't need

Every section is optional. If you have no experience yet, no certifications, or simply don't want a section in this version of the CV:

1. Expand the section in the editor.
2. At the bottom of the section, turn off **Show … in resume**, or click the eye icon in the section header.
3. The card gets a **hidden** badge and the section disappears from the preview and the PDF. Nothing is deleted — your text stays in the editor and in your backup.
4. Turn the switch back on (or click the eye icon again) whenever you want the section to reappear.

Sections that contain no content at all are also skipped automatically, so an empty section never leaves a stray heading in the PDF. The choice is saved with the resume, survives a reload, and travels with backups, so hiding is always reversible.

### Make it fit on one page

**Fit to one page** is on by default. When the content is taller than A4, the preview scales the whole sheet down just enough to fit and shows the scale in the toolbar (for example `Auto-fit 84%`). It never shrinks below 60%.

If the preview still reports more than one page:

1. Lower **Font size** slightly (10–10.5pt is a good range).
2. Reduce **Line height** to about 1.35–1.45.
3. Reduce **Page margin** to 10–14mm.
4. Hide low-value sections with the switch at the bottom of each section (or the eye icon in its header) — hidden sections are kept and can be shown again at any time.
5. Trim the oldest or least relevant bullets. Three strong bullets beat six weak ones.

The setting is saved with the resume and applies to the exported PDF.

### Export a PDF

1. Click **PDF** in the editor toolbar.
2. If the app can reach a local headless Chrome/Edge (when you run it yourself), it downloads a 210 × 297mm PDF with zero margins.
3. On Vercel, the serverless function cannot launch a browser, so the app opens the browser's print dialog instead. Choose **Save as PDF**, **Paper: A4**, **Margins: None**, and enable **Background graphics** for the most faithful result.
4. To print on paper, open the downloaded PDF and print at 100% on A4.

Chrome and Edge produce the most faithful output. The preview already shows true-scale A4 pages with dashed page-break guides, so what you see is what prints.

### Back up, restore, and move devices

- **Settings → Your data → Download backup** creates `resumecraft-backup-YYYY-MM-DD.json` containing the resume, theme, and your custom templates.
- **Settings → Restore backup** accepts that file. You can also restore a bare resume object with a `basics` key, which is the handoff format used by AI agents below.
- Restoring **replaces** the current resume content. Custom templates in the backup are added to your template list.
- There is one resume document per browser. Keep one JSON file per CV variant (for example `frontend-resume.json`, `platform-resume.json`) and restore the one you need.

---

## Generate a CV with an AI agent

ResumeCraft is deliberately friendly to AI agents: the entire resume is plain JSON, and the app can restore it without any API key or account.

Two files make an agent self-sufficient:

- **[`docs/AI_AGENT_GUIDE.md`](docs/AI_AGENT_GUIDE.md)** — the full machine-facing contract: schema, content rules, budgets, validation checklist, and handoff instructions.
- **[`examples/resume.example.json`](examples/resume.example.json)** — a complete, valid example the agent can copy.

### The handoff in three steps

1. **Give an agent the prompt below** (and your background notes). The agent can read `docs/AI_AGENT_GUIDE.md` from the repo or the live GitHub URL if it has browsing access.
2. **Ask for one JSON file**, for example `my-resume.json`. The agent returns a single JSON object in the ResumeCraft format.
3. **Load it into the app:** open the [live app](https://YOUR-PROJECT.vercel.app) → **Settings** → **Your data** → **Restore backup** → select the JSON file. The editor opens with the generated resume. Pick a template and export the PDF.

No AI key is needed for this path. The agent does the writing; ResumeCraft only renders and prints.

### Copy-paste prompt for the human

```text
You are an expert resume writer and a ResumeCraft data formatter.

Goal: create a truthful, ATS-friendly, one-page resume for me, and output it as a single JSON object that ResumeCraft can restore.

Read the full contract first if you can browse:
https://github.com/YOUR-USERNAME/ResumeCraft/blob/main/docs/AI_AGENT_GUIDE.md
A complete example is here:
https://github.com/YOUR-USERNAME/ResumeCraft/blob/main/examples/resume.example.json

Return ONE JSON object with this shape (no markdown fence if you are writing a file):

{
  "app": "resumecraft",
  "version": 1,
  "resume": {
    "basics": {
      "fullName": "",
      "headline": "",
      "email": "",
      "phone": "",
      "location": "",
      "website": "",
      "linkedin": "",
      "github": ""
    },
    "summary": "",
    "experience": [
      {
        "role": "",
        "company": "",
        "location": "",
        "start": "YYYY-MM",
        "end": "YYYY-MM",
        "current": false,
        "summary": "",
        "bullets": [""]
      }
    ],
    "education": [
      {
        "school": "",
        "degree": "",
        "field": "",
        "location": "",
        "start": "YYYY-MM",
        "end": "YYYY-MM",
        "details": ""
      }
    ],
    "skills": [{ "group": "", "items": [""] }],
    "projects": [{ "name": "", "url": "", "tech": [""], "bullets": [""] }],
    "certifications": [{ "name": "", "issuer": "", "date": "YYYY-MM", "url": "" }],
    "languages": [{ "name": "", "level": "" }],
    "custom": [{ "title": "", "text": "", "items": [""] }]
  }
}

Rules:
- Use only facts I give you. Never invent employers, dates, titles, metrics, degrees, or certifications. If a fact is missing, use "" or an empty array.
- Dates use "YYYY-MM" when a month is known, otherwise "YYYY". For an ongoing role, set "current": true and "end": "".
- Write 3–5 achievement bullets per role. One achievement per bullet, start with an action verb, include a number when I gave one, and keep each bullet under 220 characters. No markdown, no leading bullet characters.
- Target one A4 page: roughly 300–500 words of body content and at most 3–4 roles. Prioritise the last 10 years.
- Group skills sensibly and reuse the target job's keywords where they are genuinely true.
- Keep my voice, seniority, and honesty. If the target job is provided, tailor the emphasis without fabricating experience.
- Plain text only inside strings. The renderer escapes HTML for me.
- After the JSON, add a short note telling me to save it as my-resume.json and load it via Settings → Restore backup.

My details:
[PASTE EVERYTHING HERE: roles, companies, dates, achievements, education, skills, projects, certifications, languages, links, and the target job description if you have one]
```

### What a good agent will do

A competent agent should:

1. **Ask only for missing essentials** if your notes are incomplete — not a 20-question interrogation.
2. **Never invent a metric, title, date, employer, or credential.** Empty fields are better than fiction.
3. **Write for one page from the start**, not generate five pages and hope auto-fit rescues it.
4. **Use the target job description** to choose emphasis and keywords, while staying truthful.
5. **Validate the JSON** against the shape above before handing it back.
6. **Tell you exactly how to load it** — Settings → Restore backup — and remind you to download a backup afterwards.

The full rules, section budgets, and validation checklist are in **[`docs/AI_AGENT_GUIDE.md`](docs/AI_AGENT_GUIDE.md)**.

### Advanced: browser-automation agents

If the agent controls a browser (Playwright, Puppeteer, a browser tool), it can load a resume without the file picker:

1. Build the `resume` object.
2. Set `localStorage["rc-resume-v1"]` to:

   ```json
   { "state": { "resume": { "...": "the resume object" } }, "version": 1 }
   ```

3. Reload the app.

This is the same `localStorage` format the app persists. The **Restore backup** UI is still the safer, supported path because it runs schema validation and shows errors.

For custom templates, `localStorage["rc-templates-v1"]` uses the same wrapper with a `custom` array of template objects. Prefer **Templates → Import** for the same reason.

---

## Resume JSON format

`src/lib/schema.ts` is the source of truth. The parser is intentionally tolerant: every field is optional, missing strings become `""`, missing arrays become `[]`, and missing `id`s are generated. A bare object beginning with `basics` is accepted; a full backup wrapper is also accepted.

### Backup wrapper

```json
{
  "app": "resumecraft",
  "version": 1,
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "resume": {},
  "templates": []
}
```

`templates` is optional. **Restore backup** accepts either this wrapper or the inner `resume` object on its own.

### Resume object

```json
{
  "basics": {
    "fullName": "Alex Morgan",
    "headline": "Senior Frontend Engineer",
    "photo": "",
    "photoVisible": true,
    "email": "alex.morgan@hey.com",
    "phone": "+1 (415) 555-0148",
    "location": "San Francisco, CA",
    "website": "alexmorgan.dev",
    "linkedin": "linkedin.com/in/alexmorgan",
    "github": "github.com/alexmorgan"
  },
  "summary": "Frontend engineer with 8 years building products used by millions…",
  "experience": [
    {
      "id": "exp_example",
      "role": "Senior Frontend Engineer",
      "company": "Linear",
      "location": "Remote",
      "start": "2022-03",
      "end": "",
      "current": true,
      "summary": "",
      "bullets": [
        "Led the rebuild of the issue board renderer, cutting interaction latency from 180 ms to 40 ms at 5,000 issues."
      ]
    }
  ],
  "education": [
    {
      "id": "edu_example",
      "school": "University of Washington",
      "degree": "B.S.",
      "field": "Computer Science",
      "location": "Seattle, WA",
      "start": "2013-09",
      "end": "2017-06",
      "details": "Minor in Human–Computer Interaction. Graduated cum laude."
    }
  ],
  "skills": [{ "id": "skl_example", "group": "Languages", "items": ["TypeScript", "Rust", "SQL"] }],
  "projects": [
    {
      "id": "prj_example",
      "name": "downshift-lab",
      "url": "github.com/alexmorgan/downshift-lab",
      "tech": ["TypeScript", "React"],
      "bullets": ["An accessible combobox primitive with 2.4k GitHub stars and zero runtime dependencies."]
    }
  ],
  "certifications": [
    {
      "id": "crt_example",
      "name": "Certified Professional in Accessibility Core Competencies",
      "issuer": "IAAP",
      "date": "2021-05",
      "url": ""
    }
  ],
  "languages": [{ "id": "lng_en", "name": "English", "level": "Native" }],
  "custom": [
    {
      "id": "cus_example",
      "title": "Speaking",
      "text": "",
      "items": ["ReactConf 2024 — “Design systems that survive a rewrite”"]
    }
  ],
  "meta": {
    "title": "Alex Morgan — Resume",
    "templateId": "classic",
    "theme": {
      "font": "inter",
      "fontSize": 10.5,
      "lineHeight": 1.45,
      "accent": "#4f46e5",
      "margin": 14,
      "fitToOnePage": true
    },
    "sectionOrder": [
      "summary",
      "experience",
      "projects",
      "education",
      "skills",
      "certifications",
      "languages",
      "custom"
    ],
    "hiddenSections": [],
    "sidebarSections": [],
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

`meta` is optional. If omitted, the app uses the `classic` template, Inter at 10.5pt, a 14mm margin, all sections visible, and a sensible section order.

### Field rules

| Field | Rule |
| --- | --- |
| `id` | Optional everywhere. Any unique string works; the app generates one when missing. |
| Dates | `YYYY-MM` preferred, `YYYY` accepted. Empty `""` is allowed. |
| Ongoing role | `"current": true` with `"end": ""`. The renderer prints "Present". |
| `summary` (resume) | Plain text. Blank lines become paragraphs. |
| `experience[].summary` | Optional paragraph per role, above the bullets. |
| `bullets`, `items` | Arrays of plain strings. Do not include `•` or `-` prefixes. |
| `skills[].items` | Split comma lists into separate array items. |
| `photo` | Optional image data URL only. Only `cobalt`, `meridian`, and `lime` display photos. Leave `""` unless the user supplies one. |
| `meta.theme.font` | One of `inter`, `poppins`, `montserrat`, `arimo`, `serif`, `mono`. |
| `meta.theme.fontSize` | 8.5–13 (pt). |
| `meta.theme.lineHeight` | 1.2–1.8. |
| `meta.theme.margin` | 6–24 (mm). |
| `meta.templateId` | A built-in id: `classic`, `modern`, `compact`, `cobalt`, `meridian`, `lime`; or a custom template id. Unknown ids fall back to Classic. |
| `meta.sidebarSections` | Section ids pinned to `{{sidebar}}` in templates that have one. Use `[]` for one-column templates. |
| `meta.hiddenSections` | Section ids to hide. Hidden sections keep their content and can be shown again from the editor. |

Section ids are `summary`, `experience`, `education`, `skills`, `projects`, `certifications`, `languages`, and `custom`.

### Using an agent's file without the UI

If you prefer to inspect the JSON first, save it as `my-resume.json`, validate it with any JSON parser, then restore it. There is no separate "import resume JSON" button; **Settings → Restore backup** is the supported path.

---

## Templates

A template is a `{ html, css }` pair. ResumeCraft renders it in an isolated iframe and injects your content through five placeholders:

| Placeholder | Contents |
| --- | --- |
| `{{header}}` | Name, headline, contact details, optional photo |
| `{{summary}}` | The summary on its own, outside the columns |
| `{{sidebar}}` | Sections pinned to the sidebar |
| `{{main}}` | All other sections, in your order |
| `{{footer}}` | Reserved slot; the current renderer leaves it empty. All real content arrives through `{{main}}` or `{{sidebar}}`. |

A minimal skeleton:

```html
<div class="page">
  {{header}}
  {{summary}}
  <div class="columns">
    <aside class="sidebar">{{sidebar}}</aside>
    <div class="main">{{main}}{{footer}}</div>
  </div>
</div>
```

The app passes pre-rendered semantic markup into those slots:

```html
<section class="sec sec-experience" data-section="experience">
  <h2 class="sec-title">Experience</h2>
  <div class="sec-body">
    <article class="entry">
      <div class="entry-head">
        <div class="entry-headline"><span class="entry-title">Role</span><span class="entry-org">Company</span></div>
        <div class="entry-meta"><span class="dates">Mar 2022 – Present</span><span class="entry-location">Remote</span></div>
      </div>
      <div class="entry-body"><p>…</p></div>
      <ul class="bullets"><li>…</li></ul>
    </article>
  </div>
</section>
```

Theme tokens are CSS variables your template should size against:

- `--fs` — base font size in `pt`
- `--lh` — line height
- `--accent` — accent colour
- `--font` — font stack
- `--page-pad` — page margin in `mm`
- `--ink` — base text colour

Rules for a healthy template:

- Page must be A4: `.page { width: 210mm; min-height: 297mm; }` and `@page { size: 210mm 297mm; margin: 0; }`.
- Size type and spacing from tokens, not hard-coded body font sizes.
- No JavaScript, external URLs, web fonts, or `@import`. Pure HTML + CSS, inline SVG icons only.
- Keep `.entry` and `.bullets li` from breaking across pages.
- Design for zero content in any optional section.
- Use only the bundled fonts: Inter, Poppins, Montserrat, Arimo, Source Serif 4, JetBrains Mono.

### Add a template

- **From the app:** **Templates → Import** a JSON file, **Edit a copy** of a built-in template, or **From a design or PDF** to generate one with AI.
- **As a built-in:** add a file in `src/templates/`, export a `ResumeTemplate`, and register it in `src/templates/index.ts`.
- **In a backup:** include template objects in the `templates` array.

A template object looks like this:

```json
{
  "name": "Editorial One Column",
  "blurb": "A minimal single-column example.",
  "builtIn": false,
  "hasSidebar": false,
  "html": "<div class=\"page\">{{header}}{{summary}}{{main}}{{footer}}</div>",
  "css": ".page { padding: var(--page-pad); } .sec-title { color: var(--accent); }"
}
```

A complete importable example is in **[`examples/template.example.json`](examples/template.example.json)**.

Optional template fields: `defaults` (theme values applied when the template is chosen), `sectionLabels` (renamed headings), `sidebarDefaults` (sections to pin to the sidebar), `supportsPhoto`, and `shortSocialLinks`. Set `hasSidebar: true` only when the HTML actually contains `{{sidebar}}`.

### Built-in templates

| Id | Name | Character | Sidebar | Photo |
| --- | --- | --- | --- | --- |
| `classic` | Classic ATS | One column, hairline rules, safest for automated screens | No | No |
| `modern` | Modern Sidebar | Accent header with a tinted side column | Yes | No |
| `compact` | Compact Tech | Dense one-pager with mono metadata | No | No |
| `cobalt` | Cobalt Executive | Bold stacked headline, two-column editorial split | Yes | Yes |
| `meridian` | Meridian Luxe | Spaced-caps luxury layout with icon contact rail | Yes | Yes |
| `lime` | Lime Modern | Contemporary portfolio feel with a lime banner | Yes | Yes |

---

## AI features inside the app

AI is optional. The app works fully without a key; only **Import** and **From design** need a provider.

| Provider | Notes |
| --- | --- |
| Google Gemini | Free tier available. `gemini-2.5-flash` handles text and images. |
| OpenAI | Any OpenAI-compatible base URL works: OpenRouter, Groq, DeepSeek, Together, LM Studio… |
| Anthropic | Strong at structured extraction and design interpretation. |
| Ollama | Runs entirely offline on your machine. No key needed. |

Configure it in **Settings → AI provider**, then use **Test connection**.

- The key is stored in `localStorage` and forwarded per request through the app's own `/api/ai/*` routes.
- The key is never persisted server-side and never included in backups.
- On Vercel, the request goes from your browser to the Vercel function to your provider. The function is stateless.
- Files are parsed locally. Only the extracted text (or, for design generation, rendered page images) is sent to the provider.

Delete the saved key at any time with the trash icon in Settings.

---

## Run it locally

Requires **[Bun](https://bun.sh) 1.4+**. The app runs on the Bun runtime, not Node.

```bash
bun install
bun run dev        # Vite on http://localhost:5173, Hono API on http://localhost:8787
```

Open <http://localhost:5173>. The editor already contains a sample resume you can edit or reset.

### Production locally

```bash
bun run start      # builds the SPA into dist/, then serves SPA + API on :8787
```

For a direct-download PDF, install Chrome or Edge on the same machine. The server finds the browser automatically and renders a fixed-size A4 PDF. Set `RC_BROWSER` to an explicit browser path if detection fails.

### Commands

| Command | What it does |
| --- | --- |
| `bun run dev` | Web + API with hot reload |
| `bun run build` | Production SPA build into `dist/` |
| `bun run start` | Build, then serve SPA + API with Bun |
| `bun run typecheck` | Strict TypeScript check |
| `bun run test:engine` | Rendering, escaping, and slot-routing checks |
| `bun run test:pdf` | Regenerate `fixtures/test-resume.pdf` for the import flow |

### API routes

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Health check |
| `POST /api/ai/test` | Validate provider settings |
| `POST /api/ai/extract` | Convert resume text into the ResumeCraft JSON shape |
| `POST /api/ai/template` | Generate a template from a screenshot/PDF or a text brief |
| `POST /api/pdf` | Render an exact-A4 PDF with local headless Chrome/Edge |

Provider credentials are passed in the request body from the browser; there are no server environment variables to set.

---

## Deploy it

### Vercel (free tier)

1. Push this repo to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep the defaults. `vercel.json` already sets:
   - install: `bun install`
   - build: `bun run build`
   - output: `dist`
   - SPA rewrites to `index.html`
4. Deploy. `api/[...route].ts` serves the Hono app as a catch-all Node function.
5. Set no environment variables. The AI key is entered in the app, not in Vercel.
6. Replace every `YOUR-PROJECT` and `YOUR-USERNAME` occurrence with your deployment URL and repository URL.

**PDF note for Vercel:** the serverless function cannot launch Chrome, so the **PDF** button falls back to the browser print dialog. Choose **A4**, **Margins: None**, and enable background graphics. For one-click exact PDFs, self-host on a machine with Chrome/Edge.

### Any Bun host (Render, Railway, a VPS, your own machine)

```bash
bun install
bun run start
```

Set `PORT` if the host requires it (default `8787`). The server hosts both the SPA and the API. Add Chrome/Edge if you want server-rendered PDFs.

Because storage is per browser, use **Settings → Download backup** to move between devices or before clearing site data.

---

## Privacy and data model

| `localStorage` key | Contents |
| --- | --- |
| `rc-resume-v1` | The resume document, wrapped as `{ state: { resume }, version: 1 }` |
| `rc-templates-v1` | Custom templates |
| `rc-app-v1` | AI provider settings (including the API key), appearance, zoom |
| `rc-theme` | Light/dark/system preference used before first paint |

- No analytics, no accounts, no database, no server-side storage.
- Backups include the resume and custom templates, **not** your API key.
- Clearing site data deletes the resume. Download a backup first.
- AI providers receive the text or images you explicitly submit. Do not send confidential content to a provider whose policy you do not accept.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| **PDF** opens a print dialog on Vercel | Expected: serverless hosts have no Chrome. Choose A4, margins None, background graphics on. Self-host for direct downloads. |
| Printed PDF has white bars on the sides | The print dialog used US Letter. Choose A4, or use the direct PDF export on a machine with Chrome/Edge. |
| Content spills onto a second page | Auto-fit stops at 60%. Lower font size/line height/margin, hide a section with the switch at the bottom of its card, or trim content. |
| Restore backup does nothing | The file must be valid JSON and contain a `resume` object or a top-level `basics` object. |
| "An AI provider is needed for parsing" | Add a key in **Settings → AI provider** and click **Test connection**. |
| AI import says it cannot read the document | Scanned PDFs have no text layer. Paste the text into the Import page instead. Legacy `.doc` files are not supported — save as `.docx` or PDF. |
| Imported PDF is missing sections | The parser only uses text it can read. Review the parsed result before replacing, and add missing content manually. |
| Design import is approximate | Screenshot → template typically lands around 80–90% of the original. Use **Templates → Edit a copy** to refine the CSS. |
| Template import fails | The JSON must contain non-empty `html` and `css` strings. |
| Browser storage is full | Remove the photo, delete unused custom templates, or clear old backups; then retry. A photo can be several hundred KB. |
| Restoring a backup overwrote my resume | Restore replaces current content. Download a backup before restoring another variant. |
| Custom template disappeared | Custom templates are per browser. Restore a backup that includes `templates`, or export templates from the old browser. |

More questions:

- **Is it free?** The app is free to run. You pay only for an AI provider if you choose a paid one; Gemini has a free tier and Ollama is local.
- **Can I keep multiple resumes?** One document per browser. Save one JSON backup per variant and restore the one you need.
- **Does it work offline?** The editor and printing work offline after the app loads. AI features need a provider; Ollama can run locally.
- **Can I use it on mobile?** Editing works. PDF export follows the browser's print flow; a desktop browser gives the most faithful result.
- **Does it support photos?** Yes, on `cobalt`, `meridian`, and `lime`. Upload a portrait in Basics.
- **Is the PDF ATS-readable?** Yes. Export uses real text, not an image. Single-column templates such as Classic ATS are the safest choice.

---

## Project layout and commands

```text
src/
  lib/          schema (zod), stores, renderer, extraction, AI client, backups
  templates/    built-in templates: html skeleton + css
  components/   UI primitives, overlays, editor sections, preview iframe
  pages/        home, editor, templates, import, design, settings
  hooks/        debounce, theme, page title
server/         Hono app, provider adapters, prompts, PDF renderer
scripts/        engine checks, test PDF generator
api/            Vercel catch-all function
docs/           AI agent guide
examples/       agent-ready resume and template JSON
fixtures/       test PDF
```

### How rendering works

1. The editor keeps a `Resume` object in Zustand, persisted to `localStorage`.
2. `buildResumeDocument()` renders the header and each visible section to semantic HTML, fills the template's placeholders, and injects theme CSS variables.
3. The preview iframe displays that document at true A4 scale. Auto-fit measures the natural height and applies a `zoom` factor.
4. PDF export posts the same document to `/api/pdf`, where headless Chrome prints it with a fixed A4 page box.

Because the preview and the PDF use the same HTML/CSS, what you see is what prints.

### Adding a built-in template

1. Create `src/templates/my-template.ts` exporting a `ResumeTemplate`.
2. Import it and add it to `builtInTemplates` in `src/templates/index.ts`.
3. Run `bun run typecheck` and `bun run test:engine`.
4. Open **Templates** and check it with empty optional sections, long bullets, and a two-page amount of content.

---

## Contributing

Contributions are welcome, especially templates and import/design improvements.

- Keep changes consistent with the existing TypeScript, React, and Tailwind patterns.
- Run `bun run typecheck` and `bun run test:engine` before opening a PR.
- New templates must follow the contract above and use only bundled fonts.
- Do not add server-side storage or analytics; the local-first promise is the product.
- If you change the resume schema, update `docs/AI_AGENT_GUIDE.md` and `examples/resume.example.json` in the same PR.
