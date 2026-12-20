# Agent instructions

ResumeCraft is a local-first resume studio. Read this file first, then follow the path that matches your task.

## If your task is to generate a CV

Read **[`docs/AI_AGENT_GUIDE.md`](docs/AI_AGENT_GUIDE.md)** completely. It is the contract for producing a resume a human can load into the app.

Short version:

1. Use only facts the user supplied. Never invent employers, titles, dates, metrics, degrees, or certifications.
2. Produce one ResumeCraft resume object (`basics`, `summary`, arrays, optional `meta`). The full shape is in the guide.
3. Target one A4 page, roughly 300–500 words, 3–4 roles, 3–5 achievement bullets per recent role.
4. Validate the JSON before handing it back.
5. Tell the user to load it via **Settings → Your data → Restore backup**, then pick a template and export the PDF.

Useful files:

- [`docs/AI_AGENT_GUIDE.md`](docs/AI_AGENT_GUIDE.md) — the complete agent contract and checklist.
- [`examples/resume.example.json`](examples/resume.example.json) — a valid example to copy.
- [`examples/template.example.json`](examples/template.example.json) — a valid custom template to copy.
- [`src/lib/schema.ts`](src/lib/schema.ts) — the source of truth for the resume schema.

Do not modify application code when the task is only to produce a CV. Write the result to a JSON file in the workspace (for example `my-resume.json`) unless the user asks for another location.

## If your task is to contribute code

Read the main **[`README.md`](README.md)** for architecture, commands, the template contract, and the data model. Then:

```bash
bun install
bun run typecheck
bun run test:engine
bun run dev
```

Invariants to preserve:

- No accounts, analytics, database, or server-side resume storage.
- Resume data lives in `localStorage`; backups are the sync mechanism.
- Resume files are parsed client-side; only explicit AI requests send text or images.
- Templates are plain HTML + CSS with no JavaScript or external resources.
- PDF export must keep real selectable text.
- If you change the resume schema, update `docs/AI_AGENT_GUIDE.md` and `examples/resume.example.json` in the same change.
