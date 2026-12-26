import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlignLeft,
  BadgeCheck,
  Briefcase,
  Download,
  Eye,
  FolderGit2,
  GraduationCap,
  Languages,
  LayoutList,
  LayoutTemplate,
  Printer,
  Sparkles,
  Upload,
  Wrench,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useResume, useResumeStore } from '@/lib/store'
import { useAppStore } from '@/lib/app-store'
import { useTemplateStore } from '@/lib/template-store'
import { builtInTemplates, findTemplate } from '@/templates'
import type { Resume, SectionId } from '@/lib/schema'
import { SECTION_IDS, SECTION_LABELS } from '@/lib/schema'
import { buildResumeDocument, resumeDocumentTitle } from '@/lib/render'
import { applyTemplate } from '@/lib/apply-template'
import { RESUME_FONT_HREFS } from '@/lib/fonts'
import { clearImportParams, parseImportValue, readEditorParams } from '@/lib/url-params'
import type { PdfExportState } from '@/lib/export-pdf'
import { toast } from '@/lib/toast-store'
import { cn } from '@/lib/utils'
import { useDebouncedValue } from '@/hooks/use-debounced'
import type { ResumeFrameHandle } from '@/components/preview/ResumeFrame'
import { PreviewPane } from '@/components/editor/PreviewPane'
import { SectionCard } from '@/components/editor/SectionCard'
import { StyleButton, TemplateButton } from '@/components/editor/StylePanel'
import {
  BasicsEditor,
  CertificationsEditor,
  CustomEditor,
  EducationEditor,
  ExperienceEditor,
  LanguagesEditor,
  ProjectsEditor,
  SkillsEditor,
  SummaryEditor,
} from '@/components/editor/sections'
import { Button } from '@/components/ui/primitives'

type SectionConfig = {
  id: SectionId
  icon: React.ReactNode
  editor: () => React.ReactNode
  count: (resume: Resume) => string | undefined
  defaultOpen?: boolean
}

const CONFIG: Record<SectionId, SectionConfig> = {
  summary: {
    id: 'summary',
    icon: <AlignLeft className="size-3.5" />,
    editor: () => <SummaryEditor />,
    count: (r) => (r.summary.trim() ? `${r.summary.trim().split(/\s+/).length} words` : 'Empty'),
    defaultOpen: true,
  },
  experience: {
    id: 'experience',
    icon: <Briefcase className="size-3.5" />,
    editor: () => <ExperienceEditor />,
    count: (r) => (r.experience.length ? `${r.experience.length} role${r.experience.length === 1 ? '' : 's'}` : 'Empty'),
    defaultOpen: true,
  },
  projects: {
    id: 'projects',
    icon: <FolderGit2 className="size-3.5" />,
    editor: () => <ProjectsEditor />,
    count: (r) => (r.projects.length ? `${r.projects.length} project${r.projects.length === 1 ? '' : 's'}` : 'Empty'),
  },
  education: {
    id: 'education',
    icon: <GraduationCap className="size-3.5" />,
    editor: () => <EducationEditor />,
    count: (r) => (r.education.length ? `${r.education.length} entr${r.education.length === 1 ? 'y' : 'ies'}` : 'Empty'),
    defaultOpen: true,
  },
  skills: {
    id: 'skills',
    icon: <Wrench className="size-3.5" />,
    editor: () => <SkillsEditor />,
    count: (r) => (r.skills.length ? `${r.skills.length} group${r.skills.length === 1 ? '' : 's'}` : 'Empty'),
    defaultOpen: true,
  },
  certifications: {
    id: 'certifications',
    icon: <BadgeCheck className="size-3.5" />,
    editor: () => <CertificationsEditor />,
    count: (r) => (r.certifications.length ? `${r.certifications.length} listed` : 'Empty'),
  },
  languages: {
    id: 'languages',
    icon: <Languages className="size-3.5" />,
    editor: () => <LanguagesEditor />,
    count: (r) => (r.languages.length ? `${r.languages.length} listed` : 'Empty'),
  },
  custom: {
    id: 'custom',
    icon: <LayoutList className="size-3.5" />,
    editor: () => <CustomEditor />,
    count: (r) => (r.custom.length ? `${r.custom.length} section${r.custom.length === 1 ? '' : 's'}` : 'Empty'),
  },
}

export function EditorPage() {
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const hasSeenWelcome = useAppStore((state) => state.hasSeenWelcome)
  const dismissWelcome = useAppStore((state) => state.dismissWelcome)
  const customTemplates = useTemplateStore((state) => state.custom)
  const templates = useMemo(() => [...builtInTemplates, ...customTemplates], [customTemplates])
  const template = findTemplate(templates, resume.meta.templateId)
  const frameRef = useRef<ResumeFrameHandle>(null)
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  // URL handoff for automation: `?import=` / `?data=` / `?template=` / `?export=pdf`.
  const [params] = useState(() => readEditorParams(window.location.search))
  const [pdfState, setPdfState] = useState<PdfExportState>('idle')
  const exportingRef = useRef(false)
  const importedRef = useRef(false)
  const autoExportRef = useRef(false)

  const resumeHtml = useMemo(
    () =>
      buildResumeDocument({
        resume,
        templateHtml: template.html,
        templateCss: template.css,
        fontHrefs: RESUME_FONT_HREFS,
        sectionLabels: template.sectionLabels,
        supportsPhoto: template.supportsPhoto,
        shortSocialLinks: template.shortSocialLinks,
      }),
    [resume, template],
  )
  const debouncedDocument = useDebouncedValue(resumeHtml, 160)

  const orderedSections = useMemo(() => {
    const seen = new Set<SectionId>()
    const ordered: SectionId[] = []
    for (const id of resume.meta.sectionOrder as SectionId[]) {
      if (SECTION_IDS.includes(id) && !seen.has(id)) {
        seen.add(id)
        ordered.push(id)
      }
    }
    for (const id of SECTION_IDS) if (!seen.has(id)) ordered.push(id)
    return ordered
  }, [resume.meta.sectionOrder])

  // Apply `?import=` / `?data=` / `?template=` before the first paint, so the
  // preview never flashes the resume that was already in localStorage.
  useLayoutEffect(() => {
    if ((!params.importValue && !params.templateId) || importedRef.current) return
    importedRef.current = true
    try {
      if (params.importValue) {
        const imported = parseImportValue(params.importValue)
        const store = useResumeStore.getState()
        store.replace(imported.resume)
        for (const item of imported.templates) {
          useTemplateStore.getState().add({
            name: item.name,
            blurb: item.blurb,
            html: item.html,
            css: item.css,
            hasSidebar: item.hasSidebar,
            supportsPhoto: item.supportsPhoto,
            shortSocialLinks: item.shortSocialLinks,
            defaults: item.defaults,
            sectionLabels: item.sectionLabels,
            sidebarDefaults: item.sidebarDefaults,
          })
        }
        toast.success(
          'Resume imported from link',
          `${imported.resume.basics.fullName || 'Resume'} is loaded in this browser.`,
        )
      }
      if (params.templateId) {
        const available = [...builtInTemplates, ...useTemplateStore.getState().custom]
        const requested = available.find((item) => item.id === params.templateId)
        if (requested) useResumeStore.getState().update((draft) => applyTemplate(draft, requested))
        else toast.error('Unknown template in URL', `No template with the id “${params.templateId}”.`)
      }
    } catch (error) {
      toast.error('Import link failed', error instanceof Error ? error.message : 'That link does not contain a resume.')
    } finally {
      clearImportParams()
    }
  }, [params])

  /**
   * Downloads the PDF. Always a real file: the server's headless browser prints
   * the exact preview document, and failures surface as an error — the browser
   * print dialog is never opened.
   */
  const runExport = useCallback(async (expectedDocument?: string) => {
    if (exportingRef.current) return
    const frame = frameRef.current
    if (!frame) {
      toast.error('PDF export is not ready', 'Wait for the preview to finish loading and try again.')
      return
    }
    exportingRef.current = true
    setPdfState('working')
    try {
      // The preview iframe is hidden below the xl breakpoint; make it visible so
      // it is laid out before it is captured.
      setView('preview')
      await new Promise((resolve) => window.setTimeout(resolve, 90))
      const ready = await frame.whenReady(expectedDocument)
      if (!ready) {
        setPdfState('error')
        toast.error('PDF export timed out', 'The preview did not finish loading. Try again.')
        return
      }
      const result = await frame.exportPdf()
      if (result.ok) {
        setPdfState('downloaded')
        toast.success('PDF downloaded', 'Exact A4 copy of the preview — no side margins.')
      } else {
        setPdfState('error')
        toast.error('PDF export failed', result.error)
      }
    } finally {
      exportingRef.current = false
    }
  }, [])

  // `?export=pdf`: wait for the debounced document to settle, then download
  // once. The debounce dependency restarts the timer if the import lands late.
  useEffect(() => {
    if (!params.exportPdf || autoExportRef.current) return
    const timer = window.setTimeout(() => {
      if (autoExportRef.current) return
      autoExportRef.current = true
      void runExport(debouncedDocument)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [params.exportPdf, debouncedDocument, runExport])

  useEffect(() => {
    document.title = `${resumeDocumentTitle(resume)} · ResumeCraft`
  }, [resume])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        toast.success('Saved in this browser')
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'p') {
        event.preventDefault()
        void runExport()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [runExport])

  const moveSection = (id: SectionId, up: boolean) => {
    update((draft) => {
      const index = draft.meta.sectionOrder.indexOf(id)
      const target = up ? index - 1 : index + 1
      if (index < 0 || target < 0 || target >= draft.meta.sectionOrder.length) return
      const next = [...draft.meta.sectionOrder]
      ;[next[index], next[target]] = [next[target], next[index]]
      draft.meta.sectionOrder = next
    })
  }

  return (
    <div className="flex h-full min-h-0">
      {/* Editor column */}
      <div
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col border-r border-line xl:w-[440px] xl:flex-none 2xl:w-[500px]',
          view === 'preview' && 'hidden xl:flex',
        )}
      >
        {/* Automation hook: a stable, readable status for the PDF export. */}
        <p id="pdf-export-status" data-state={pdfState} role="status" aria-live="polite" className="sr-only">
          {pdfState === 'working'
            ? 'Preparing PDF download'
            : pdfState === 'downloaded'
              ? 'PDF downloaded'
              : pdfState === 'error'
                ? 'PDF export failed'
                : 'PDF export idle'}
        </p>
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3.5">
          <input
            value={resume.meta.title}
            onChange={(event) => update((draft) => void (draft.meta.title = event.target.value))}
            aria-label="Document title"
            placeholder="Untitled resume"
            className="min-w-0 flex-1 truncate rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-[14px] font-[600] text-ink transition hover:border-line focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent-ring/30"
          />
          <div className="hidden items-center gap-1.5 lg:flex">
            <TemplateButton id="template-picker" testId="template-picker" />
            <StyleButton />
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setView('preview')}
            className="shrink-0 xl:hidden"
            aria-label="Show preview"
          >
            <Eye className="size-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
          <Button
            id="download-pdf"
            data-testid="download-pdf"
            data-pdf-state={pdfState}
            size="sm"
            onClick={() => void runExport()}
            loading={pdfState === 'working'}
            className="shrink-0"
            aria-label="Download PDF"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </Button>
        </div>

        <div className="flex items-center gap-1.5 border-b border-line px-3.5 py-2 lg:hidden">
          <TemplateButton id="template-picker-mobile" testId="template-picker-mobile" />
          <StyleButton />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[680px] flex-col gap-2.5 px-3.5 py-4 pb-24">
            <AnimatePresence initial={false}>
              {!hasSeenWelcome ? (
                <motion.section
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="relative overflow-hidden rounded-2xl border border-accent/25 bg-accent-soft/60 p-4">
                    <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" aria-hidden />
                    <div className="relative">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[13.5px] font-[650] text-ink">Welcome to your studio</p>
                          <p className="mt-0.5 text-[12px] leading-relaxed text-ink-soft">
                            Free, private and yours. Three ways to begin:
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={dismissWelcome}
                          className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition hover:bg-surface hover:text-ink"
                          aria-label="Dismiss welcome"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                      <div className="mt-3 grid gap-1.5 sm:grid-cols-3">
                        <Link
                          to="/import"
                          className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-[12px] font-[550] text-ink-soft transition hover:border-accent/40 hover:text-accent"
                        >
                          <Upload className="size-3.5 shrink-0" /> Import my resume
                        </Link>
                        <Link
                          to="/templates"
                          className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-[12px] font-[550] text-ink-soft transition hover:border-accent/40 hover:text-accent"
                        >
                          <LayoutTemplate className="size-3.5 shrink-0" /> Choose a template
                        </Link>
                        <button
                          type="button"
                          data-testid="download-pdf-welcome"
                          onClick={() => void runExport()}
                          className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-left text-[12px] font-[550] text-ink-soft transition hover:border-accent/40 hover:text-accent"
                        >
                          <Printer className="size-3.5 shrink-0" /> Download PDF
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.section>
              ) : null}
            </AnimatePresence>

            <section className="card overflow-hidden">
              <div className="flex items-center gap-2.5 px-3 py-2.5">
                <span className="grid size-7 place-items-center rounded-lg bg-bg text-muted">
                  <Sparkles className="size-3.5" />
                </span>
                <div>
                  <p className="text-[13.5px] font-[600] text-ink">Basics</p>
                  <p className="mt-0.5 text-[11.5px] text-muted">Name, contact details and headline</p>
                </div>
              </div>
              <div className="border-t border-line/70 px-3.5 pb-4 pt-3.5">
                <BasicsEditor />
              </div>
            </section>

            {orderedSections.map((id, index) => {
              const config = CONFIG[id]
              const inSidebar = resume.meta.sidebarSections.includes(id)
              return (
                <SectionCard
                  key={id}
                  id={id}
                  title={SECTION_LABELS[id]}
                  icon={config.icon}
                  count={config.count(resume)}
                  hidden={resume.meta.hiddenSections.includes(id)}
                  onToggleHidden={() =>
                    update((draft) => {
                      draft.meta.hiddenSections = draft.meta.hiddenSections.includes(id)
                        ? draft.meta.hiddenSections.filter((value) => value !== id)
                        : [...draft.meta.hiddenSections, id]
                    })
                  }
                  sidebar={template.hasSidebar}
                  inSidebar={inSidebar}
                  onToggleSidebar={() =>
                    update((draft) => {
                      draft.meta.sidebarSections = inSidebar
                        ? draft.meta.sidebarSections.filter((value) => value !== id)
                        : [...draft.meta.sidebarSections, id]
                    })
                  }
                  onMoveUp={() => moveSection(id, true)}
                  onMoveDown={() => moveSection(id, false)}
                  canMoveUp={index > 0}
                  canMoveDown={index < orderedSections.length - 1}
                  defaultOpen={config.defaultOpen}
                >
                  {config.editor()}
                </SectionCard>
              )
            })}

            <p className="px-1 pt-2 text-center text-[11px] leading-relaxed text-muted">
              Autosaved in this browser. Export a backup from{' '}
              <span className="font-[600] text-ink-soft">Settings</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Preview column */}
      <PreviewPane
        document={debouncedDocument}
        frameRef={frameRef}
        onDownloadPdf={() => void runExport()}
        pdfState={pdfState}
        onEdit={() => setView('edit')}
        className={cn('flex-1', view === 'edit' && 'hidden xl:flex')}
      />
    </div>
  )
}
