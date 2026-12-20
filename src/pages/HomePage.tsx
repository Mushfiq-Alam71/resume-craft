import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Code2,
  FileDown,
  FileUp,
  LayoutTemplate,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { Logo, ThemeToggle } from '@/components/layout/Shell'
import { ResumeFrame } from '@/components/preview/ResumeFrame'
import { Button } from '@/components/ui/primitives'
import { usePageTitle } from '@/hooks/use-page-title'
import { buildResumeDocument } from '@/lib/render'
import { RESUME_FONT_HREFS } from '@/lib/fonts'
import { sampleResume } from '@/lib/sample'
import { builtInTemplates, type ResumeTemplate } from '@/templates'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------- */
/*  Resume thumbnails rendered with the real engine                            */
/* -------------------------------------------------------------------------- */

function usePreviewDocument(template: ResumeTemplate) {
  const previewResume = useMemo(
    () => ({
      ...sampleResume,
      meta: {
        ...sampleResume.meta,
        templateId: template.id,
        theme: {
          ...sampleResume.meta.theme,
          ...template.defaults,
          fitToOnePage: true,
        },
        sidebarSections: template.hasSidebar
          ? (template.sidebarDefaults ?? ['skills', 'certifications', 'languages'])
          : [],
      },
    }),
    [template],
  )

  return useMemo(
    () =>
      buildResumeDocument({
        resume: previewResume,
        templateHtml: template.html,
        templateCss: template.css,
        fontHrefs: RESUME_FONT_HREFS,
        sectionLabels: template.sectionLabels,
        supportsPhoto: template.supportsPhoto,
        shortSocialLinks: template.shortSocialLinks,
      }),
    [previewResume, template],
  )
}

/**
 * A real, print-accurate A4 preview of the sample resume in the given template.
 * `width` is in CSS pixels; the frame scales the true 793.7px page down to it.
 */
function TemplateSheet({ template, width }: { template: ResumeTemplate; width: number }) {
  const document = usePreviewDocument(template)
  return (
    <div
      className="pointer-events-none relative overflow-hidden rounded-xl border border-line bg-white"
      style={{ width, height: 297 * (width / 210) }}
    >
      <ResumeFrame document={document} scale={width / 793.7} guides={false} />
    </div>
  )
}

/** Width of the wrapper, so the preview can scale to any column. */
function useMeasuredWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width
      if (next) setWidth(Math.round(next))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/* -------------------------------------------------------------------------- */
/*  Hero                                                                       */
/* -------------------------------------------------------------------------- */

function HeroPreview() {
  const [templateId, setTemplateId] = useState('modern')
  const template = builtInTemplates.find((item) => item.id === templateId) ?? builtInTemplates[0]
  const [stageRef, stageWidth] = useMeasuredWidth<HTMLDivElement>()
  const sheetWidth = Math.min(stageWidth || 260, 384)

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-[460px]">
      <div className="relative">
        <div
          aria-hidden
          className="absolute -inset-8 -z-10 rounded-[3rem] bg-[radial-gradient(closest-side,var(--accent-soft),transparent)] opacity-90"
        />
        <div aria-hidden className="absolute inset-x-5 bottom-1 top-5 rotate-[3deg] rounded-2xl border border-line bg-surface/70 shadow-card" />
        <div aria-hidden className="absolute inset-x-2.5 bottom-0.5 top-2.5 rotate-[1.5deg] rounded-2xl border border-line bg-surface/85 shadow-card" />

        <div className="relative rounded-2xl border border-line bg-surface/95 p-2.5 shadow-pop backdrop-blur">
          <div className="flex items-center gap-2 px-1.5 pb-2.5 pt-1">
            <span className="flex gap-1" aria-hidden>
              <span className="size-2 rounded-full bg-danger/70" />
              <span className="size-2 rounded-full bg-warning/70" />
              <span className="size-2 rounded-full bg-success/70" />
            </span>
            <span className="ml-1 truncate text-[11px] font-[550] text-muted">
              {template.name} · A4 210 × 297 mm
            </span>
            <span className="ml-auto hidden shrink-0 items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] font-[600] text-accent sm:inline-flex">
              <ScanLine className="size-3" />
              1 page
            </span>
          </div>

          <div ref={stageRef} className="overflow-hidden rounded-xl bg-bg p-2">
            <div className="mx-auto w-fit">
              <TemplateSheet template={template} width={sheetWidth} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-1.5">
        {builtInTemplates.map((item) => {
          const active = item.id === template.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTemplateId(item.id)}
              aria-pressed={active}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11.5px] font-[550] transition',
                active
                  ? 'border-accent/40 bg-accent-soft text-accent'
                  : 'border-line bg-surface/70 text-muted hover:border-line-strong hover:text-ink',
              )}
            >
              {item.name.replace(' ATS', '').replace(' Sidebar', '')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Content                                                                    */
/* -------------------------------------------------------------------------- */

const FEATURES = [
  {
    icon: FileDown,
    title: 'Real A4 PDFs',
    body: 'True 210 × 297 mm pages with selectable, machine-readable text — so applicant tracking systems can actually read it.',
  },
  {
    icon: Code2,
    title: 'Templates are code',
    body: 'Six built-in designs, each plain HTML + CSS with no JavaScript. Edit one, import your own, or generate one from a screenshot.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    body: 'No accounts, no analytics, no database. Your resume, templates and style live in this browser and stay there.',
  },
  {
    icon: FileUp,
    title: 'Start from what you have',
    body: 'Drop a PDF, DOCX, TXT or Markdown file and it becomes editable sections. The file itself never leaves your device.',
  },
  {
    icon: ScanLine,
    title: 'One page, every time',
    body: 'Auto-fit measures the rendered sheet and scales it just enough to land on a single page — never below 60% legibility.',
  },
  {
    icon: Wand2,
    title: 'AI is optional',
    body: 'Bring Gemini, OpenAI, Anthropic or a local Ollama model for import and design capture. The editor works fully without one.',
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Write or import',
    body: 'Fill in basics, experience, skills and projects — or let the importer turn an existing file into structured fields.',
  },
  {
    step: '02',
    title: 'Pick a template',
    body: 'Swap designs instantly. Your content flows into any template, so nothing is ever locked into a layout.',
  },
  {
    step: '03',
    title: 'Export and back up',
    body: 'Download a pixel-accurate A4 PDF, then save a JSON backup to move the whole studio to another device.',
  },
]

const PRIVACY_POINTS = [
  'No sign-up, no email, no password',
  'Your resume is stored in localStorage, not on a server',
  'Files are parsed locally in the browser',
  'Only the AI request you trigger leaves your device',
  'Backups are plain JSON you control',
]

const GALLERY = ['modern', 'cobalt', 'lime']
  .map((id) => builtInTemplates.find((template) => template.id === id))
  .filter((template): template is ResumeTemplate => Boolean(template))

const SECTION_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#templates', label: 'Templates' },
  { href: '#privacy', label: 'Privacy' },
]

function SectionHeading({
  eyebrow,
  title,
  body,
  align = 'left',
}: {
  eyebrow: string
  title: string
  body?: string
  align?: 'left' | 'center'
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <p className="text-[11.5px] font-[650] uppercase tracking-[0.16em] text-accent">{eyebrow}</p>
      <h2 className="mt-3 text-[clamp(1.7rem,3.6vw,2.6rem)] font-[700] leading-[1.06] tracking-[-0.03em] text-ink">
        {title}
      </h2>
      {body ? <p className="mt-4 text-[14.5px] leading-relaxed text-muted">{body}</p> : null}
    </div>
  )
}

export function HomePage() {
  usePageTitle('Craft your resume')

  return (
    <div className="h-dvh overflow-y-auto bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center gap-3 px-4 sm:gap-5 sm:px-8">
          <Logo />
          <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
            {SECTION_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-[13px] font-[550] text-muted transition hover:bg-surface hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle compact />
            <Link to="/templates" className="hidden sm:block lg:hidden">
              <Button variant="ghost" size="sm">
                Templates
              </Button>
            </Link>
            <Link to="/editor">
              <Button size="sm">
                Open editor
                <ArrowRight className="hidden size-3.5 sm:block" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
          <div className="absolute -top-64 left-[8%] size-[38rem] rounded-full bg-accent/20 blur-[150px]" />
          <div className="absolute -top-40 right-[2%] size-[30rem] rounded-full bg-[oklch(0.78_0.13_200)]/20 blur-[130px]" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1180px] items-center gap-14 px-5 pb-16 pt-14 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-[11.5px] font-[600] text-ink-soft shadow-xs backdrop-blur"
            >
              <span className="relative grid size-2 place-items-center">
                <span className="absolute size-2 animate-ping rounded-full bg-success/60" />
                <span className="size-1.5 rounded-full bg-success" />
              </span>
              Local-first · no account, no cloud
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 text-[clamp(2.6rem,6.2vw,4.3rem)] font-[700] leading-[0.96] tracking-[-0.045em] text-ink"
            >
              A resume that looks{' '}
              <span className="relative inline-block whitespace-nowrap">
                <span className="absolute inset-x-0 bottom-[0.08em] z-0 h-[0.34em] rounded-full bg-accent/25" aria-hidden />
                <span className="relative z-10">designed</span>
              </span>
              ,
              <br />
              not typed.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-[54ch] text-[16px] leading-relaxed text-muted sm:text-[16.5px]"
            >
              ResumeCraft is a private resume studio in your browser. Write once, restyle it with real HTML/CSS
              templates, and download a crisp A4 PDF with selectable text.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-col gap-2.5 sm:flex-row sm:items-center"
            >
              <Link to="/editor">
                <Button size="lg" className="w-full sm:w-auto">
                  Start writing free
                  <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link to="/templates">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                  <LayoutTemplate className="size-4" />
                  Explore templates
                </Button>
              </Link>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-[550] text-muted"
            >
              {['No signup', 'No upload to a server', 'No watermark'].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <Check className="size-3.5 text-success" />
                  {item}
                </li>
              ))}
            </motion.ul>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <HeroPreview />
          </motion.div>
        </div>
      </section>

      {/* Feature strip */}
      <section id="features" className="scroll-mt-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-16 sm:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Everything in one place"
            title="A studio, not a form."
            body="Most resume builders give you a text box and a colour picker. ResumeCraft gives you a real layout engine, real templates and a real print pipeline."
          />

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.2), ease: [0.22, 1, 0.36, 1] }}
                className="card group p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-accent-ink">
                  <feature.icon className="size-[18px]" />
                </span>
                <h3 className="mt-4 text-[14.5px] font-[650] tracking-tight text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{feature.body}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 border-y border-line bg-surface/50">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-16 sm:px-8 lg:py-24">
          <SectionHeading
            eyebrow="How it works"
            title="From blank page to printed PDF in three moves."
            align="center"
          />

          <div className="relative mt-12 grid gap-6 md:grid-cols-3 md:gap-5">
            <div
              aria-hidden
              className="absolute left-[16%] right-[16%] top-6 hidden h-px bg-[linear-gradient(to_right,transparent,var(--line-strong),transparent)] md:block"
            />
            {STEPS.map((step, index) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.35, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex flex-col items-center text-center"
              >
                <span className="relative grid size-12 place-items-center rounded-2xl border border-line bg-surface text-[13px] font-[700] tabular-nums text-accent shadow-card">
                  {step.step}
                </span>
                <h3 className="mt-4 text-[15px] font-[650] tracking-tight text-ink">{step.title}</h3>
                <p className="mt-1.5 max-w-[34ch] text-[13px] leading-relaxed text-muted">{step.body}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link to="/editor">
              <Button variant="secondary" size="md">
                Try it with the sample resume
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Template gallery */}
      <section id="templates" className="scroll-mt-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 py-16 sm:px-8 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              eyebrow="Built-in templates"
              title="Six layouts, one set of content."
              body="Every design is plain HTML + CSS, previewed at true A4 scale. Switch whenever you like — your text never changes."
            />
            <Link to="/templates" className="shrink-0">
              <Button variant="secondary" size="md">
                Browse all six
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid justify-items-center gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GALLERY.map((template, index) => (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="card w-full max-w-[330px] overflow-hidden p-3"
              >
                <div className="flex justify-center overflow-hidden rounded-xl bg-bg/70 p-2">
                  <TemplateSheet template={template} width={236} />
                </div>
                <div className="mt-3 flex items-start justify-between gap-2 px-0.5">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-[600] text-ink">{template.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-muted">{template.blurb}</p>
                  </div>
                  <Link
                    to="/templates"
                    className="shrink-0 rounded-lg px-2 py-1 text-[11.5px] font-[600] text-accent transition hover:bg-accent-soft"
                  >
                    View
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="scroll-mt-24">
        <div className="mx-auto w-full max-w-[1180px] px-5 pb-16 sm:px-8 lg:pb-24">
          <div className="relative overflow-hidden rounded-3xl bg-accent px-6 py-12 text-accent-ink sm:px-10 sm:py-14 lg:px-14">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid opacity-[0.12]" />
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 size-[26rem] rounded-full bg-accent-ink/10 blur-3xl" />

            <div className="relative grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className="text-[11.5px] font-[650] uppercase tracking-[0.16em] opacity-70">Privacy by default</p>
                <h2 className="mt-3 text-[clamp(1.8rem,3.8vw,2.7rem)] font-[700] leading-[1.04] tracking-[-0.035em]">
                  Your resume is nobody&apos;s business but yours.
                </h2>
                <p className="mt-4 max-w-xl text-[14px] leading-relaxed opacity-80">
                  No account to create, no database to leak, no analytics quietly watching. The document, your
                  templates and your style live in this browser — and backups are plain JSON you keep.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <Link to="/editor">
                    <Button
                      size="md"
                      className="bg-accent-ink text-accent shadow-none hover:bg-accent-ink/90 active:bg-accent-ink/90"
                    >
                      Open your studio
                      <ArrowRight className="size-4" />
                    </Button>
                  </Link>
                  <Link to="/settings">
                    <Button
                      size="md"
                      variant="ghost"
                      className="text-accent-ink hover:bg-accent-ink/10 hover:text-accent-ink"
                    >
                      See what is stored
                    </Button>
                  </Link>
                </div>
              </div>

              <ul className="grid gap-2">
                {PRIVACY_POINTS.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-3 rounded-2xl bg-accent-ink/10 px-4 py-3 text-[13px] font-[550] ring-1 ring-accent-ink/10 backdrop-blur"
                  >
                    <Check className="mt-0.5 size-4 shrink-0 opacity-80" />
                    <span className="opacity-90">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden border-t border-line">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-grid opacity-25 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_100%,black,transparent)]" />
          <div className="absolute -bottom-40 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-accent/15 blur-[140px]" />
        </div>
        <div className="relative mx-auto flex w-full max-w-[760px] flex-col items-center px-5 py-20 text-center sm:px-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
            <Sparkles className="size-5" />
          </span>
          <h2 className="mt-5 text-[clamp(1.9rem,4.4vw,3rem)] font-[700] leading-[1.05] tracking-[-0.035em] text-ink">
            Your next role deserves a better first page.
          </h2>
          <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-muted">
            The sample resume is already loaded, so there is nothing to set up. Open the editor, make it yours, and
            print a PDF you would be happy to hand across a table.
          </p>
          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Link to="/editor">
              <Button size="lg" className="w-full sm:w-auto">
                Start writing free
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Link to="/import">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                <FileUp className="size-4" />
                Import an existing resume
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-surface/40">
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              A local-first resume studio. No accounts, no analytics, no server-side storage.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2 text-[12.5px] font-[550] sm:grid-cols-3">
            <Link to="/editor" className="text-muted transition hover:text-ink">
              Editor
            </Link>
            <Link to="/templates" className="text-muted transition hover:text-ink">
              Templates
            </Link>
            <Link to="/import" className="text-muted transition hover:text-ink">
              Import
            </Link>
            <Link to="/design" className="text-muted transition hover:text-ink">
              From design
            </Link>
            <Link to="/settings" className="text-muted transition hover:text-ink">
              Settings
            </Link>
            <a href="#privacy" className="text-muted transition hover:text-ink">
              Privacy
            </a>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-1 border-t border-line/70 px-5 py-5 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} ResumeCraft</p>
          <p>Your data stays in this browser. Export a backup before you clear it.</p>
        </div>
      </footer>
    </div>
  )
}
