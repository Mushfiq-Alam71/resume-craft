# AI Agent Guide: Generate a ResumeCraft CV

**Audience:** an AI agent (or a human directing one) that has never seen ResumeCraft and needs to produce a CV a person can load into the app.

**Deliverable:** one valid JSON file containing a `resume` object in the ResumeCraft format, plus a short handoff message.

**You do not need API access, a key, or an account.** ResumeCraft restores the JSON locally in the browser.

- Live app: <https://YOUR-PROJECT.vercel.app>
- Source: <https://github.com/YOUR-USERNAME/ResumeCraft>
- Complete example: [`examples/resume.example.json`](../examples/resume.example.json)
- Template example: [`examples/template.example.json`](../examples/template.example.json)

> Replace every `YOUR-PROJECT` and `YOUR-USERNAME` occurrence when you publish the repo, so an agent reading a copy of this file can reach the live app.

---

## 1. Your job in one paragraph

Turn the user's real background into a concise, truthful, ATS-friendly, one-page resume; format it as a single ResumeCraft JSON object; validate it; and tell the user how to load it — either **Settings → Your data → Restore backup** or an `/editor?import=<base64url JSON>` link. If the user asks for a matching visual design, also produce a template JSON with `html` and `css`. If you control HTTP, you can even return the finished PDF yourself with `POST /api/render`.

**The one non-negotiable rule:** never invent facts. No invented employer, title, date, metric, degree, certification, tool, or achievement. If you do not have a fact, use `""`, `[]`, or omit the optional field. A shorter truthful resume beats a complete-looking fiction.

---

## 2. Workflow

### Step 1 — Intake

Use what the user already gave you. Ask only for missing essentials, at most a few questions at a time:

1. Target role, target job description (optional), and location/remote preference.
2. Current or most recent title, company, dates, and 2–4 achievements with any numbers.
3. Earlier roles (at least title, company, dates), education, skills, and links.

Do not block on optional fields. You can produce a strong resume without a photo, website, certifications, or languages.

### Step 2 — Decide the strategy

| Situation | Section order | Emphasis |
| --- | --- | --- |
| Student / new grad | Summary (optional) → Education → Projects → Skills → Experience → Certifications | Projects, coursework, internships, measurable school work |
| 1–5 years | Summary → Experience → Skills → Projects → Education | Recent roles and shipped work |
| 5–12 years | Summary → Experience → Skills → Projects (optional) → Education | Scope, ownership, outcomes, leadership |
| 12+ years / leadership | Summary → Experience → Skills → Education → Certifications | Last 10–15 years, business outcomes, team/org scope |
| Career changer | Summary → Relevant skills/projects → Experience (reframed) → Education | Transferable evidence for the target role |
| Freelance / contract | Summary → Experience (client engagements) → Projects → Skills → Education | Client outcomes, duration, stack, repeat work |

If the user has a target job description, extract 8–12 important keywords and map each one to real evidence. Tailor emphasis; do not keyword-stuff and do not claim experience the user does not have.

### Step 3 — Write the content

Aim for roughly **300–500 words of body content** and **one A4 page**. The app has auto-fit, but auto-fit is a safety net, not a licence to write two pages. Design for one page from the start. (The bundled example is intentionally compact; it demonstrates shape, not maximum length.)

**Summary (40–80 words):**

> `[Role/identity] with [X years] in [domain]. [Proof point with scope or metric]. [Proof point with a second strength]. [Optional line connecting to the target role].`

Example:

> Frontend engineer with 8 years building products used by millions. Led a rewrite that cut interaction latency from 180ms to 40ms across 5,000-issue workspaces. Strengths in design systems, accessibility, and performance budgets.

**Experience bullets (3–5 per role):**

Use: **action verb + what you did + how/scope + result**.

Good:

- "Cut checkout page load from 4.2s to 1.1s by code-splitting the payment bundle, lifting conversion 4.1%."
- "Mentored 4 engineers through their first production launches and introduced a review checklist adopted by 3 teams."

Weak:

- "Responsible for the checkout page."
- "Worked on performance improvements."
- "Helped with various frontend tasks."

Rules:

- One achievement per bullet.
- Start with a strong past-tense verb for previous roles, present-tense verb for the current role.
- No first-person pronouns. No "Responsible for", "Helped with", "Worked on", "Duties included".
- Include a number when the user gave one. **Never invent a number.**
- Keep each bullet under ~220 characters. Two lines in the PDF is the maximum.
- No markdown, no trailing period needed, no leading `-`, `•`, or `*`.
- Name the technology only when it is relevant to the achievement.

Strong verbs: led, built, shipped, designed, launched, migrated, reduced, increased, cut, automated, scaled, owned, introduced, replaced, simplified, negotiated, mentored, hired, recovered, turned around.

Weak words to remove: passionate, hard-working, team player, go-getter, synergy, various, several (unless scope), assisted, participated.

**Other sections:**

- **Education:** school, degree, field, dates. Add honours or relevant coursework only if true.
- **Skills:** 2–4 groups. Split comma-separated lists into array items. Prefer concrete tools and practices over vague traits.
- **Projects:** name, optional URL, tech array, 1–3 outcome bullets. Good for early-career and career-change candidates.
- **Certifications:** only current, relevant, verifiable ones.
- **Languages:** language plus an honest level (Native, Fluent, Professional, Conversational, Basic).
- **Custom:** awards, publications, speaking, volunteering, or a short "Career break" note if the user wants one. Do not create a custom section just to fill space.

### Step 4 — Fit the page

1. Max 3–4 roles unless the user has 15+ years and insists on more.
2. 3–4 bullets for the two most recent roles; 2–3 for older roles.
3. Drop roles older than ~10–15 years unless they are directly relevant.
4. One skills block is usually enough; 2–3 groups is the practical maximum.
5. Education can be two lines once the user has work experience.
6. If content still exceeds one page, cut the least relevant bullet first, then the oldest role, then a low-value section.

### Step 5 — Validate before answering

Run this checklist literally:

- [ ] The output is valid JSON (no comments, no trailing commas, no `undefined`, no markdown fence if writing a file).
- [ ] Top level is either `{ "app": "resumecraft", "version": 1, "resume": { ... } }` or `{ "resume": { ... } }` or the bare resume object starting with `basics`.
- [ ] `basics`, `summary`, and all arrays exist. Empty arrays are fine.
- [ ] Every experience entry has a `role` or `company` and at least one non-empty bullet.
- [ ] Dates match `YYYY-MM` or `YYYY`; ongoing roles have `"current": true` and `"end": ""`.
- [ ] No field contains markdown, HTML, bullet characters, or `undefined`.
- [ ] No invented facts, metrics, dates, titles, employers, degrees, or certificates.
- [ ] No duplicate roles or repeated bullets.
- [ ] Approximate word count is within roughly 300–500 for a one-page target.
- [ ] If `id` values are present, they are unique.
- [ ] `meta.templateId`, if set, is one of the built-in ids or a known custom id.
- [ ] The handoff message tells the user to save the file and use **Settings → Restore backup**.
- [ ] The user is reminded to download a backup after loading.

### Step 6 — Hand off

Answer with:

1. A one-paragraph summary of what you produced and any assumptions.
2. The complete JSON in a code block (or attach `my-resume.json`).
3. Loading instructions.
4. A reminder that they can change template/style in the app and export the PDF.

Handoff template:

```text
Done — your resume is in my-resume.json.

To load it, pick one:
- Open Settings → Your data → Restore backup and choose my-resume.json, or
- Open this link: https://YOUR-PROJECT.vercel.app/editor?import=<base64url JSON>

Then open Templates and pick a style (Classic ATS is the safest for automated screens), and click PDF.
The PDF downloads directly — there is no print dialog, on Vercel or locally.

Restoring replaces the resume currently in that browser, so download a backup first if you have content you want to keep. After loading, use Settings → Download backup to save your own copy.
```

---

## 3. Output contract

### Full shape

```json
{
  "app": "resumecraft",
  "version": 1,
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "resume": {
    "basics": {
      "fullName": "",
      "headline": "",
      "photo": "",
      "photoVisible": true,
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
        "id": "exp_1",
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
        "id": "edu_1",
        "school": "",
        "degree": "",
        "field": "",
        "location": "",
        "start": "YYYY-MM",
        "end": "YYYY-MM",
        "details": ""
      }
    ],
    "skills": [{ "id": "skl_1", "group": "", "items": [""] }],
    "projects": [
      {
        "id": "prj_1",
        "name": "",
        "url": "",
        "tech": [""],
        "bullets": [""]
      }
    ],
    "certifications": [
      { "id": "crt_1", "name": "", "issuer": "", "date": "YYYY-MM", "url": "" }
    ],
    "languages": [{ "id": "lng_1", "name": "", "level": "" }],
    "custom": [{ "id": "cus_1", "title": "", "text": "", "items": [""] }],
    "meta": {
      "title": "My Resume",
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
        "education",
        "skills",
        "projects",
        "certifications",
        "languages",
        "custom"
      ],
      "hiddenSections": [],
      "sidebarSections": [],
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  }
}
```

`app`, `version`, `exportedAt`, `templates`, `meta`, and every `id` are optional. A bare `{ "basics": ..., ... }` object also restores. The schema is tolerant, but producing the full shape avoids surprises.

### Field reference

| Path | Type | Required? | Notes |
| --- | --- | --- | --- |
| `basics.fullName` | string | Strongly recommended | Falls back to "Your Name" in the preview. |
| `basics.headline` | string | Recommended | Target-role headline, not a generic trait. |
| `basics.photo` | string | No | Data URL only, max 400,000 chars, PNG/JPEG/WebP. Leave `""` unless the user supplies one. Only Cobalt, Meridian, and Lime display it. |
| `basics.photoVisible` | boolean | No | Default `true`. |
| `basics.email` | string | Recommended | Plain address; the app creates the `mailto:` link. |
| `basics.phone` | string | Recommended | Plain text in the user's preferred format. |
| `basics.location` | string | Recommended | City, region/country, or "Remote". Do not include a full street address. |
| `basics.website` | string | No | Domain or URL. The app adds `https://` when missing. |
| `basics.linkedin` | string | No | URL or handle. |
| `basics.github` | string | No | URL or handle. |
| `summary` | string | Recommended | 40–80 words. Blank lines become paragraphs, but a single paragraph is best. |
| `experience[].role` | string | Yes* | *At least one of `role`/`company` must be non-empty for the entry to render. |
| `experience[].company` | string | Yes* | See above. |
| `experience[].location` | string | No | "Remote", city, or blank. |
| `experience[].start` | string | Recommended | `YYYY-MM`, or `YYYY` if the month is unknown. |
| `experience[].end` | string | No | Empty for current roles. |
| `experience[].current` | boolean | No | `true` prints "Present". |
| `experience[].summary` | string | No | Optional paragraph above the bullets. |
| `experience[].bullets` | string[] | Yes | 1–5 items. No leading bullet characters. |
| `education[].school` | string | Yes* | At least school or degree. |
| `education[].degree` | string | Yes* | For example "B.S.", "MSc", "Diploma". |
| `education[].field` | string | No | For example "Computer Science". |
| `education[].details` | string | No | Honours, thesis, relevant coursework. |
| `skills[].group` | string | No | For example "Languages", "Tools", "Practices". |
| `skills[].items` | string[] | Yes | One skill per item, not a comma-joined string. |
| `projects[].name` | string | Yes | Project or product name. |
| `projects[].url` | string | No | Repository, demo, or case study. |
| `projects[].tech` | string[] | No | Short technology tags. |
| `projects[].bullets` | string[] | No | Outcome-focused, 1–3 items. |
| `certifications[].name` | string | Yes | Only current, relevant certifications. |
| `certifications[].issuer` | string | No | Issuing body. |
| `certifications[].date` | string | No | `YYYY-MM` or `YYYY`. |
| `custom[].title` | string | Yes | Becomes the section heading. |
| `custom[].text` | string | No | Paragraph content. |
| `custom[].items` | string[] | No | Bullet content. |
| `meta.title` | string | No | Internal document title and PDF filename basis. |
| `meta.templateId` | string | No | `classic`, `modern`, `compact`, `cobalt`, `meridian`, `lime`. |
| `meta.theme.font` | string | No | `inter`, `poppins`, `montserrat`, `arimo`, `serif`, `mono`. |
| `meta.theme.fontSize` | number | No | 8.5–13. 10–10.5 is the safe range. |
| `meta.theme.lineHeight` | number | No | 1.2–1.8. 1.35–1.45 is the safe range. |
| `meta.theme.accent` | string | No | Any CSS colour. |
| `meta.theme.margin` | number | No | 6–24 mm. 12–16 is the safe range. |
| `meta.theme.fitToOnePage` | boolean | No | Default `true`. |
| `meta.sectionOrder` | string[] | No | Section ids in display order. |
| `meta.hiddenSections` | string[] | No | Section ids to hide. |
| `meta.sidebarSections` | string[] | No | Section ids to pin to `{{sidebar}}`; irrelevant for one-column templates. |

Valid section ids: `summary`, `experience`, `education`, `skills`, `projects`, `certifications`, `languages`, `custom`.

### Text rules

- Strings are plain text. The renderer escapes HTML, so `<`, `>`, and `&` are safe but HTML will show literally.
- No markdown (`**`, `_`, `#`, backticks) inside strings.
- No leading `-`, `•`, `*`, or numbering in bullets; the template supplies the marker.
- No trailing spaces. Trim every string.
- Keep punctuation consistent. Match the user's spelling convention (US or UK).
- Links can omit `https://`; the app normalises them.
- Em dashes are fine. Avoid emoji unless the user explicitly wants them.

---

## 4. Content playbook

### Make bullets credible

Every strong bullet answers at least two of these:

- **What** changed? (feature, system, process, team)
- **How**? (technology, method, collaboration)
- **How much**? (users, revenue, latency, percentage, headcount, time saved)
- **Why it mattered**? (business or user outcome)

If the user gave no metrics, use scope facts they did give: team size, number of systems, duration, user segment, geography, budget. If they gave none, write a precise qualitative bullet rather than inventing a number.

### Cut these

- "Responsible for…" / "Duties included…"
- "Assisted with…" / "Participated in…"
- "Passionate about…" / "Hard-working team player"
- "Various tasks" / "multiple projects" without scope
- Unsupported superlatives ("world-class", "best-in-class")
- Skills the user cannot defend in an interview
- Personal data: age, marital status, religion, national ID, full address, photo unless locally expected and explicitly provided
- References or "References available on request"

### Tailor without lying

1. Identify the target role's 8–12 recurring nouns and verbs.
2. Keep only keywords the user's evidence supports.
3. Reorder bullets so the most relevant evidence comes first.
4. Mirror the target job's job title in `basics.headline` only if it is an honest description of the user's level.
5. Never change dates, employers, titles, or degrees to fit a posting.

### Employment gaps and short roles

- Do not hide or merge roles.
- Year-only dates are acceptable if the user prefers not to expose months.
- A short, truthful custom section ("Career break", "Parental leave", "Sabbatical") is fine if the user wants it.
- Focus the resume on skills and outcomes, not on explaining every gap.

### Multiple languages

- Keep the JSON field names in English; put all user-facing content in the user's language.
- Use the same date format (`YYYY-MM`) regardless of language.
- If the user wants translated section headings, produce a custom template with `sectionLabels` or note that the app's headings are English by default.

### Multiple CV variants

The app stores one resume per browser. If the user asks for several targeted variants, produce a separate JSON file for each (for example `frontend-resume.json`, `platform-resume.json`) and tell them to restore the one they need.

---

## 5. Optional: generate a matching template

If the user asks for a design, produce a template JSON as a second file. A template is plain HTML + CSS; there is no JavaScript.

### Template shape

```json
{
  "name": "Editorial One Column",
  "blurb": "A minimal single-column resume with an editorial type scale.",
  "builtIn": false,
  "hasSidebar": false,
  "html": "<div class=\"page\">{{header}}{{summary}}{{main}}{{footer}}</div>",
  "css": ".page { padding: var(--page-pad); } .sec-title { color: var(--accent); }"
}
```

A complete importable example: [`examples/template.example.json`](../examples/template.example.json).

Optional template fields: `defaults` (theme values), `sectionLabels` (renamed headings), `sidebarDefaults` (sections pinned to the sidebar), `supportsPhoto`, and `shortSocialLinks`. Set `hasSidebar: true` only when the HTML contains `{{sidebar}}`.

### Placeholders

| Placeholder | Filled with |
| --- | --- |
| `{{header}}` | Name, headline, contacts, optional photo |
| `{{summary}}` | Summary, outside the columns |
| `{{sidebar}}` | Sections pinned to the sidebar |
| `{{main}}` | All remaining sections |
| `{{footer}}` | Reserved slot; the current renderer leaves it empty. |

Use `{{summary}}` only if you want the summary outside the columns. If you omit it, the summary is rendered as a normal section inside `{{main}}`.

### Markup you receive

```html
<header class="resume-header">
  <div class="header-main"><h1 class="name">…</h1><p class="headline">…</p></div>
  <ul class="contacts"><li class="contact">…</li></ul>
</header>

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

Other classes:

- `.sec-summary` with `.summary`
- `.sec-education`
- `.sec-skills` with `.skill-group` → `.skill-group-label` + `.chips` → `.chip`
- `.sec-projects` with `.entry-link`
- `.sec-certifications` with `.cert-list` → `.cert` → `.cert-main` → `.cert-name` + `.cert-issuer`
- `.sec-languages` with `.lang-list` → `.lang` → `.lang-name` + `.lang-level`
- `.sec-custom-item` for user-defined sections

### Template rules

- `.page { width: 210mm; min-height: 297mm; }` and `@page { size: 210mm 297mm; margin: 0; }`.
- Size from tokens: `var(--fs)`, `var(--lh)`, `var(--accent)`, `var(--font)`, `var(--page-pad)`.
- Use mm for spatial values.
- No JavaScript, external URLs, images, web fonts, or `@import`. Inline SVG is allowed.
- Do not use `position: fixed`. Absolute positioning only for decoration anchored to `.page`.
- Add `break-inside: avoid` to `.entry` and `.bullets li`.
- The design must look correct with empty optional sections.
- Keep body text at or above `calc(var(--fs) * 0.9)`.
- If there is a sidebar, paint the tint on `.page` with a background gradient so it survives page breaks.
- Use only Inter, Poppins, Montserrat, Arimo, Source Serif 4, and JetBrains Mono.

### Importing a template

1. Save the object as `my-template.json`.
2. Open **Templates → Import**.
3. Select the file. It appears under **Your templates**.
4. Click **Use**, then check the editor preview with long bullets and empty sections.

A template can also be included in the backup's `templates` array, but the Templates importer is the safer path.

---

## 6. Advanced automation

### URL handoff (recommended for browser agents)

Build the URL from the JSON — no file picker, no `localStorage` writes:

```text
https://YOUR-PROJECT.vercel.app/editor?import=<base64url JSON>&export=pdf
```

| Parameter | Meaning |
| --- | --- |
| `import` | Base64url of the resume JSON (bare resume, `{ resume }`, or a full backup). |
| `data` | The same payload as URL-encoded raw JSON instead of base64url. |
| `template` | Built-in template id to apply: `classic`, `modern`, `compact`, `cobalt`, `meridian`, `lime`. Works with or without an import. |
| `export` | `pdf` (or `download`, `1`, `true`, `yes`) downloads the PDF once the document renders. |

```js
// Node / Bun: build a link from the resume object
const payload = Buffer.from(JSON.stringify(resume)).toString('base64url')
const url = `https://YOUR-PROJECT.vercel.app/editor?import=${payload}&template=classic&export=pdf`
```

Behaviour to rely on:

- The payload is validated with the same schema as **Restore backup**; invalid input shows an error toast and leaves the current resume untouched.
- The `import`, `data`, and `template` parameters are removed from the address bar after they are applied. `export` is kept.
- The PDF download starts automatically after the preview renders, so a Playwright `page.waitForEvent('download')` works without clicking anything.
- Keep the JSON compact (a few kilobytes) to stay inside proxy URL limits. Larger resumes should use `POST /api/render`.

Stable selectors if you drive the UI instead:

| Element | Selector |
| --- | --- |
| Download PDF | `#download-pdf` (`data-pdf-state`: `idle`, `working`, `downloaded`, `error`) |
| Download PDF (preview pane) | `#download-pdf-preview` |
| Export state (live region) | `#pdf-export-status[data-state]` |
| Template picker | `#template-picker` |
| Template option | `[data-testid="template-option-classic"]` |
| Restore backup | `#restore-backup` and `#restore-backup-input` |
| Download backup | `#download-backup` |

### Render a PDF from JSON with one request

`POST /api/render` takes the resume JSON and returns the PDF file. No browser, UI, or API key is needed.

```bash
curl -X POST https://YOUR-PROJECT.vercel.app/api/render \
  -H "content-type: application/json" \
  --data-binary @my-resume.json \
  -o resume.pdf
```

The body may be a bare resume object, `{ "resume": ... }`, or a full backup. Optional fields:

| Field | Purpose |
| --- | --- |
| `templateId` | Built-in template id. Defaults to `meta.templateId`, then `classic`. |
| `template` | Custom `{ html, css, hasSidebar?, sectionLabels?, supportsPhoto?, shortSocialLinks? }`. |
| `theme` | Partial overrides: `font`, `fontSize`, `lineHeight`, `accent`, `margin`, `fitToOnePage`. |
| `filename` | Download name. Defaults to `meta.title`, or `<full name> — Resume` when no title was set. |

`auto-fit` runs on the server, so long content is still scaled onto one A4 page. The response headers include `X-ResumeCraft-Template` and `X-ResumeCraft-Renderer`; errors come back as JSON with an `error` message and a `code`. `GET /api/health` reports `pdf.available` and `pdf.renderer`.

Server renders use the system font stack because the deployment's hashed webfont assets are not available to the API. Use the editor's **PDF** button when pixel-identical webfonts matter.

### Load a resume directly into `localStorage`

As a fallback, if you control a browser, set `rc-resume-v1` before the app loads:

```js
localStorage.setItem(
  "rc-resume-v1",
  JSON.stringify({
    state: { resume: resumeObject },
    version: 1,
  }),
);
location.reload();
```

Then wait for the app to hydrate. This bypasses the file picker. It also bypasses the UI's validation, so validate the JSON yourself.

### Load custom templates directly

```js
localStorage.setItem(
  "rc-templates-v1",
  JSON.stringify({
    state: { custom: [templateObject] },
    version: 1,
  }),
);
location.reload();
```

Each template object needs at least `name`, `html`, `css`, `hasSidebar`, and `builtIn: false`.

### Do not touch

- Do not read, modify, or set `rc-app-v1` — it contains the user's AI API key.
- Do not clear `localStorage`.
- Do not upload the user's resume to a third-party service unless the user explicitly asks and understands the privacy trade-off.

### AI endpoints (not needed for a JSON handoff)

These exist for the app itself and require the user's provider settings:

- `POST /api/ai/extract` with `{ text, settings }` returns `{ resume }`.
- `POST /api/ai/template` with `{ settings, images?, instructions?, previous? }` returns `{ template }`.
- `POST /api/pdf` with `{ html, filename, baseHref }` returns a PDF of a full resume document.
- `POST /api/render` with resume JSON returns a PDF directly (see above).

---

## 7. Prompts

### Prompt a human can give an agent

The README contains a full copy-paste prompt. The minimum viable version:

```text
Read docs/AI_AGENT_GUIDE.md and examples/resume.example.json from
https://github.com/YOUR-USERNAME/ResumeCraft.

Create a truthful, ATS-friendly, one-page resume for the role below and return it as one ResumeCraft JSON file named my-resume.json.

Rules:
- Use only the facts I provide. Never invent metrics, titles, dates, employers, degrees, or certificates.
- Dates: YYYY-MM. Ongoing role: "current": true and "end": "".
- 3–5 achievement bullets per role, one per bullet, under 220 characters, no markdown.
- Target roughly 300–500 words of body content and one A4 page.
- After the JSON, tell me how to load it via Settings → Restore backup.

Target role:
[ROLE AND JOB DESCRIPTION]

My background:
[PASTE ROLES, DATES, ACHIEVEMENTS, EDUCATION, SKILLS, PROJECTS, LINKS]
```

### Questions an agent may ask a human

Ask only what blocks a good draft:

1. What role are you targeting, and do you have the job description?
2. For your current/most recent role: title, company, dates, and 2–4 things you shipped or improved — with any numbers you remember.
3. What are the earlier roles and dates you want included?
4. Education, certifications, and links you want shown?
5. Any constraints: one page, no photo, no location, a specific template, or a spelling convention?

### Prompt for a template

```text
Using docs/AI_AGENT_GUIDE.md from ResumeCraft, create a template JSON for a one-page A4 resume.

Return one JSON object: { "name": string, "blurb": string, "hasSidebar": boolean, "html": string, "css": string }.

Use only the placeholders {{header}}, {{summary}}, {{sidebar}}, {{main}}, {{footer}}.
Size from CSS variables --fs, --lh, --accent, --font, --page-pad.
No JavaScript, external URLs, images, or web fonts.
The design must survive empty optional sections.

Style brief:
[MINIMAL / EDITORIAL / TECHNICAL / EXECUTIVE / COLOUR / FONT PREFERENCE]
```

---

## 8. Edge cases

| Case | What to do |
| --- | --- |
| User has no paid work experience | Lead with education, projects, volunteering, coursework, and relevant skills. Use honest project bullets with scope. |
| User is a student | Education first; include expected graduation date, relevant coursework, projects, internships, and any measurable outcomes. |
| User is a career changer | Lead with a skills-first summary and relevant projects; reframe earlier work around transferable outcomes. |
| User has 15+ years | Include 4–6 roles maximum. Older roles can be one line with no bullets. Consider a two-page PDF only if the user explicitly wants it and the content justifies it. |
| User is a freelancer | List client engagements as experience entries, with client name and outcome. Group small engagements if needed. |
| User has a gap | Do not hide it. Use year-only dates if preferred, and add a short truthful custom section only if the user wants one. |
| User has no metrics | Use scope facts: team size, systems, users, geography, duration, budget. Never invent numbers. |
| User is in a non-English market | Keep JSON keys in English and content in the user's language. Note that default section headings are English unless a custom template renames them. |
| User wants a photo | Only include a data URL if they provide one. The app accepts PNG/JPEG/WebP up to 400,000 characters and downscales uploads, but an agent should not fabricate or fetch a photo. |
| User asks for two pages | The app can render multiple A4 pages. Set `meta.theme.fitToOnePage` to `false` if they want natural pagination, and only exceed one page when the experience justifies it. |
| User asks for a academic CV | ResumeCraft is optimised for professional resumes. Use `custom` for publications, teaching, grants, and conference talks, and expect a longer document; this is outside the one-page default. |

---

## 9. Final checklist

Before you answer the user:

- [ ] I used only facts the user provided.
- [ ] The JSON parses.
- [ ] Every date is `YYYY-MM` or `YYYY`.
- [ ] Current roles have `"current": true` and `"end": ""`.
- [ ] Every bullet is plain text, starts with an action verb, and is under 220 characters.
- [ ] There are 3–5 bullets for recent roles and fewer for older ones.
- [ ] The resume is roughly 300–500 words and fits one A4 page.
- [ ] The section order matches the user's career stage.
- [ ] Skills are grouped and split into array items.
- [ ] No markdown, HTML, leading bullet characters, or placeholder text remains.
- [ ] No duplicate roles or bullets.
- [ ] The handoff explains **Settings → Restore backup** (or an `?import=` link) and that **PDF** downloads directly.
- [ ] I reminded the user to download a backup after loading.
