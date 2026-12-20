import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  FileText,
  ImageUp,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Wand2,
  AlertTriangle,
  Images,
} from 'lucide-react'
import { isAiConfigured, useAppStore } from '@/lib/app-store'
import { useResume, useResumeStore } from '@/lib/store'
import { useTemplateStore } from '@/lib/template-store'
import { generateTemplateWithAi, type GeneratedTemplate, type TemplateImage } from '@/lib/ai-client'
import type { RenderedPdfPage } from '@/lib/extract'
import { buildResumeDocument } from '@/lib/render'
import { RESUME_FONT_HREFS } from '@/lib/fonts'
import { sampleResume } from '@/lib/sample'
import { toast } from '@/lib/toast-store'
import { cn } from '@/lib/utils'
import { Dropzone } from '@/components/upload/Dropzone'
import { ResumeFrame } from '@/components/preview/ResumeFrame'
import { AutoTextarea, Button, Input, Textarea } from '@/components/ui/primitives'
import { usePageTitle } from '@/hooks/use-page-title'

export function DesignPage() {
  usePageTitle('Design from a screenshot or PDF')
  const navigate = useNavigate()
  const ai = useAppStore((state) => state.ai)
  const configured = isAiConfigured(ai)
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const addTemplate = useTemplateStore((state) => state.add)

  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [pdfPages, setPdfPages] = useState<RenderedPdfPage[]>([])
  const [pdfTotalPages, setPdfTotalPages] = useState(0)
  const [preparing, setPreparing] = useState(false)
  const [instructions, setInstructions] = useState('')
  const [generated, setGenerated] = useState<GeneratedTemplate | null>(null)
  const [name, setName] = useState('My design')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [boxWidth, setBoxWidth] = useState(640)
  const previewBox = useRef<HTMLDivElement>(null)

  const isPdf = Boolean(file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)))

  useEffect(() => {
    const el = previewBox.current
    if (!el) return
    const observer = new ResizeObserver((entries) => setBoxWidth(entries[0].contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setPreviewUrl(null)
    setPdfPages([])
    setPdfTotalPages(0)
    if (!file) {
      setPreparing(false)
      return
    }

    if (!(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      setPreparing(false)
      return () => URL.revokeObjectURL(url)
    }

    let cancelled = false
    setPreparing(true)
    void (async () => {
      try {
        const { renderPdfToImages } = await import('@/lib/extract')
        const rendered = await renderPdfToImages(file)
        if (!cancelled) {
          setPdfPages(rendered.pages)
          setPdfTotalPages(rendered.totalPages)
        }
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : 'Could not read that PDF.'
        setError(message)
        setFile(null)
        toast.error('Could not read the PDF', message)
      } finally {
        if (!cancelled) setPreparing(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [file])

  const previewResume = resume.basics.fullName ? resume : sampleResume
  const document = useMemo(() => {
    if (!generated) return ''
    return buildResumeDocument({
      resume: { ...previewResume, meta: { ...previewResume.meta, templateId: 'custom' } },
      templateHtml: generated.html,
      templateCss: generated.css,
      fontHrefs: RESUME_FONT_HREFS,
    })
  }, [generated, previewResume])

  const scale = Math.max(0.35, Math.min(0.85, (boxWidth - 24) / 793.7))

  const generate = async () => {
    setError(null)
    if (!configured) {
      setError('Add an AI key in Settings first.')
      return
    }
    if (!file && !instructions.trim()) {
      setError('Add a screenshot, a PDF, or describe the design you want.')
      return
    }
    if (isPdf && !pdfPages.length) {
      setError(preparing ? 'Still rendering the PDF — try again in a moment.' : 'That PDF could not be read.')
      return
    }
    setBusy(true)
    try {
      const images: TemplateImage[] = []
      if (file) {
        if (isPdf) {
          images.push(
            ...pdfPages.map((page) => ({
              data: page.dataUrl.split(',')[1] ?? '',
              mimeType: 'image/png',
            })),
          )
        } else {
          const { fileToBase64 } = await import('@/lib/extract')
          images.push({ data: await fileToBase64(file), mimeType: file.type || 'image/png' })
        }
      }
      const template = generated
        ? await generateTemplateWithAi(ai, {
            instructions: instructions || undefined,
            previous: { html: generated.html, css: generated.css },
          })
        : await generateTemplateWithAi(ai, {
            images,
            instructions: instructions || undefined,
          })
      setGenerated(template)
      setName(template.name || 'My design')
      toast.success('Template generated', 'Check the preview, then save it if you like it.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Generation failed.'
      setError(message)
      toast.error('Could not generate the template', message)
    } finally {
      setBusy(false)
    }
  }

  const save = () => {
    if (!generated) return
    const template = addTemplate({
      name: name.trim() || generated.name,
      html: generated.html,
      css: generated.css,
      hasSidebar: generated.hasSidebar,
      blurb: !file ? 'AI-built from a description' : isPdf ? 'AI-built from a PDF' : 'AI-built from a screenshot',
    })
    update((draft) => {
      draft.meta.templateId = template.id
      if (!template.hasSidebar) draft.meta.sidebarSections = []
    })
    toast.success('Template saved', 'You can refine its CSS any time from Templates.')
    navigate('/editor')
  }

  const clearSource = () => {
    setFile(null)
    setGenerated(null)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 pb-24 sm:px-6">
        <header className="mb-6">
          <Link
            to="/editor"
            className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-[550] text-muted transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Back to editor
          </Link>
          <h1 className="text-[26px] font-[700] tracking-tight text-ink">Turn a design or PDF into a template</h1>
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Screenshot any resume you like, or drop a PDF of an existing CV — a vision model will rebuild it as real
            HTML and CSS. Tune it with plain-English notes, then save it to your collection.
          </p>
        </header>

        {!configured ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning-soft px-4 py-3">
            <p className="text-[12.5px] text-ink-soft">
              <span className="font-[650]">A vision-capable model is required.</span> Configure one in Settings.
            </p>
            <Link to="/settings">
              <Button size="sm">Open settings</Button>
            </Link>
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          {/* Controls */}
          <div className="flex flex-col gap-4">
            <div className="card p-4">
              {preparing ? (
                <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-bg/40 text-center">
                  <Loader2 className="size-5 animate-spin text-accent" />
                  <p className="text-[12.5px] font-[550] text-ink-soft">Rendering the PDF…</p>
                  <p className="text-[11px] text-muted">Pages are rasterised in your browser</p>
                </div>
              ) : previewUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-line">
                  <img src={previewUrl} alt="Uploaded design" className="max-h-64 w-full object-cover object-top" />
                  <button
                    type="button"
                    onClick={clearSource}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
                    aria-label="Remove screenshot"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ) : pdfPages.length ? (
                <div className="relative overflow-hidden rounded-xl border border-line bg-white">
                  <div className="h-64 w-full overflow-hidden bg-white">
                    <img
                      src={pdfPages[0].dataUrl}
                      alt="First page of the uploaded PDF"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10.5px] font-[600] text-white backdrop-blur">
                    <FileText className="size-3" />
                    {pdfPages.length < pdfTotalPages
                      ? `PDF · first ${pdfPages.length} of ${pdfTotalPages} pages`
                      : `PDF · ${pdfPages.length} ${pdfPages.length === 1 ? 'page' : 'pages'}`}
                  </span>
                  <button
                    type="button"
                    onClick={clearSource}
                    className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg bg-black/55 text-white backdrop-blur transition hover:bg-black/75"
                    aria-label="Remove PDF"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ) : (
                <Dropzone
                  accept=".png,.jpg,.jpeg,.webp,.pdf,image/*,application/pdf"
                  icon={<ImageUp className="size-5" />}
                  title="Drop a screenshot or PDF"
                  hint="PNG, JPEG, WebP or PDF · first 3 PDF pages"
                  onFile={(chosen) => {
                    setFile(chosen)
                    setGenerated(null)
                    setError(null)
                  }}
                />
              )}
              <p className="mt-3 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted">
                <Images className="mt-0.5 size-3.5 shrink-0" />
                Generated layouts land around 80–90% of the original. Expect to nudge spacing in the CSS editor.
              </p>
            </div>

            <div className="card p-4">
              <label className="label" htmlFor="instructions">
                {generated ? 'Refine it' : 'Notes (optional)'}
              </label>
              <AutoTextarea
                id="instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder={
                  generated
                    ? 'e.g. tighter spacing, bigger name, accent only on section titles'
                    : 'e.g. two columns, serif headings, teal accent, very minimal'
                }
                className="min-h-20 text-[13px]"
              />
              {error ? (
                <p className="mt-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-[12px] leading-relaxed text-ink-soft">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-danger" />
                  {error}
                </p>
              ) : null}
              <Button
                onClick={generate}
                disabled={busy || preparing || (!file && !instructions.trim())}
                loading={busy}
                className="mt-3 w-full"
              >
                {busy ? 'Designing…' : generated ? 'Regenerate' : 'Generate template'}
              </Button>
              {!file && !generated ? (
                <p className="mt-2 text-center text-[11px] text-muted">
                  No screenshot or PDF? Describe the style instead.
                </p>
              ) : null}
            </div>

            <AnimatePresence>
              {generated ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card p-4"
                >
                  <label className="label" htmlFor="template-name">
                    Template name
                  </label>
                  <Input
                    id="template-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="h-9 text-[13px]"
                  />
                  <Button onClick={save} className="mt-3 w-full">
                    <Save className="size-4" />
                    Save & use this template
                  </Button>
                  <details className="mt-3 text-[11.5px] text-muted">
                    <summary className="cursor-pointer select-none font-[550] text-ink-soft">View raw CSS</summary>
                    <Textarea
                      readOnly
                      value={generated.css}
                      className="mt-2 h-40 font-mono text-[10.5px] leading-relaxed"
                    />
                  </details>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Preview */}
          <div className="card flex min-h-[520px] flex-col overflow-hidden">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
              <p className="text-[12px] font-[600] text-ink-soft">Preview</p>
              <span className="rounded-full border border-line bg-bg px-2 py-0.5 text-[10.5px] font-[550] text-muted">
                with your data
              </span>
            </div>
            <div
              ref={previewBox}
              className="relative min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_1px_1px,var(--line)_1px,transparent_0)] [background-size:18px_18px] p-3"
            >
              {busy ? (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
                    <Loader2 className="size-5 animate-spin" />
                  </span>
                  <div>
                    <p className="text-[13.5px] font-[600] text-ink">Sketching the layout</p>
                    <p className="text-[12px] text-muted">Reading spacing, type scale and colour…</p>
                  </div>
                </div>
              ) : generated ? (
                <div className="flex justify-center">
                  <ResumeFrame document={document} scale={scale} guides={false} />
                </div>
              ) : (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 px-8 text-center">
                  <span className="grid size-14 place-items-center rounded-2xl border border-line bg-elevated text-muted">
                    <Wand2 className="size-6" />
                  </span>
                  <div>
                    <p className="text-[14px] font-[600] text-ink">Your generated design appears here</p>
                    <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">
                      It is rendered with your actual resume content, at print size, so what you see is what the PDF
                      will look like.
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
                    <Sparkles className="size-3.5" />
                    A4 · 210 × 297 mm
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
