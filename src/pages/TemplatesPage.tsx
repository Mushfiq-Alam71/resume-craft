import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Check,
  Download,
  ImageUp,
  MoreHorizontal,
  Pencil,
  PencilLine,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Code2,
  Wand2,
} from 'lucide-react'
import { useResume, useResumeStore } from '@/lib/store'
import { useTemplateStore } from '@/lib/template-store'
import { builtInTemplates } from '@/templates'
import type { ResumeTemplate } from '@/templates/types'
import { buildResumeDocument, resumeDocumentTitle } from '@/lib/render'
import { RESUME_FONT_HREFS } from '@/lib/fonts'
import { sampleResume } from '@/lib/sample'
import { applyTemplate } from '@/lib/apply-template'
import { applyDocumentEdit, type DocumentEditKind } from '@/lib/document-edit'
import { exportPdf, type PdfExportState } from '@/lib/export-pdf'
import { fixSeparatorSpacing } from '@/lib/template-utils'
import { toast } from '@/lib/toast-store'
import { useDebouncedValue } from '@/hooks/use-debounced'
import { usePageTitle } from '@/hooks/use-page-title'
import { cn, downloadFile, fileSafeName } from '@/lib/utils'
import { ResumeFrame } from '@/components/preview/ResumeFrame'
import { DocumentFrame, type DocumentFrameHandle } from '@/components/preview/DocumentFrame'
import { Button, Input, Segmented, Textarea } from '@/components/ui/primitives'
import { ConfirmDialog, MenuItem, Modal, Popover } from '@/components/ui/overlays'

const THUMB_WIDTH = 236

function findEditingTarget(
  id: string | null,
  custom: ResumeTemplate[],
): { template: ResumeTemplate; copy: boolean } | null {
  if (!id) return null
  const builtIn = builtInTemplates.find((template) => template.id === id)
  if (builtIn) return { template: builtIn, copy: true }
  const own = custom.find((template) => template.id === id)
  return own ? { template: own, copy: false } : null
}

function findTemplateById(id: string | null, custom: ResumeTemplate[]): ResumeTemplate | null {
  if (!id) return null
  return [...builtInTemplates, ...custom].find((template) => template.id === id) ?? null
}

function TemplateThumb({
  template,
  resume,
  width = THUMB_WIDTH,
  accentFallback = true,
}: {
  template: ResumeTemplate
  resume: ReturnType<typeof useResume>
  width?: number
  accentFallback?: boolean
}) {
  const previewResume = useMemo(() => {
    const source = resume.basics.fullName ? resume : sampleResume
    return {
      ...source,
      meta: {
        ...source.meta,
        templateId: template.id,
        // Gallery thumbnails always show a tidy single-page result, even if the
        // user's own resume has auto-fit turned off.
        theme: {
          ...(accentFallback ? { ...source.meta.theme, ...template.defaults } : source.meta.theme),
          fitToOnePage: true,
        },
        sidebarSections: template.hasSidebar
          ? (template.sidebarDefaults ??
            (source.meta.sidebarSections.length ? source.meta.sidebarSections : ['skills', 'certifications', 'languages']))
          : [],
      },
    }
  }, [resume, template, accentFallback])

  const document = useMemo(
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

  const scale = width / 793.7

  return (
    <div
      className="pointer-events-none relative overflow-hidden rounded-xl border border-line bg-white"
      style={{ width, height: 297 * (width / 210) }}
    >
      <ResumeFrame document={document} scale={scale} guides={false} />
    </div>
  )
}

export function TemplatesPage() {
  usePageTitle('Templates')
  const navigate = useNavigate()
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const { custom, add, update: updateTemplate, remove } = useTemplateStore()
  const [searchParams] = useSearchParams()
  const editParam = searchParams.get('edit')
  const documentParam = searchParams.get('document')
  const [editing, setEditing] = useState<{ template: ResumeTemplate; copy: boolean } | null>(() =>
    findEditingTarget(editParam, custom),
  )
  const [documentEditing, setDocumentEditing] = useState<ResumeTemplate | null>(() =>
    findTemplateById(documentParam, custom),
  )
  const [deleting, setDeleting] = useState<ResumeTemplate | null>(null)
  const [previewing, setPreviewing] = useState<ResumeTemplate | null>(null)
  const importRef = useRef<HTMLInputElement>(null)

  // `/templates?edit=<id>` and `?document=<id>` open the matching editor, then
  // clear the parameter so a reload doesn't reopen it.
  useEffect(() => {
    if (!editParam && !documentParam) return
    const own = useTemplateStore.getState().custom
    if (editParam) setEditing(findEditingTarget(editParam, own))
    if (documentParam) setDocumentEditing(findTemplateById(documentParam, own))
    navigate('/templates', { replace: true })
  }, [editParam, documentParam, navigate])

  const use = (template: ResumeTemplate) => {
    update((draft) => applyTemplate(draft, template))
    toast.success(`${template.name} applied`, template.hasSidebar ? 'Pin sections to the sidebar from the editor.' : undefined)
    navigate('/editor')
  }

  const importTemplate = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<ResumeTemplate>
      if (!parsed.html || !parsed.css) throw new Error('Missing html or css.')
      const template = add({
        name: parsed.name || file.name.replace(/\.json$/i, ''),
        blurb: parsed.blurb,
        html: parsed.html,
        css: parsed.css,
        hasSidebar: parsed.hasSidebar,
        supportsPhoto: parsed.supportsPhoto,
        shortSocialLinks: parsed.shortSocialLinks,
        defaults: parsed.defaults,
        sectionLabels: parsed.sectionLabels,
        sidebarDefaults: parsed.sidebarDefaults,
      })
      toast.success('Template imported', template.name)
    } catch (error) {
      toast.error('Import failed', error instanceof Error ? error.message : 'Invalid template file.')
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 pb-24 sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-[700] tracking-tight text-ink">Templates</h1>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-muted">
              Every template is plain HTML + CSS. Pick one and your content flows in — nothing is locked in.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) importTemplate(file)
                event.target.value = ''
              }}
            />
            <Button variant="secondary" size="sm" onClick={() => importRef.current?.click()}>
              <Upload className="size-3.5" />
              Import
            </Button>
            <Link to="/design">
              <Button size="sm">
                <ImageUp className="size-3.5" />
                From a design or PDF
              </Button>
            </Link>
          </div>
        </header>

        <div className="mb-3 flex items-center gap-2 px-0.5">
          <h2 className="text-[12px] font-[650] uppercase tracking-[0.1em] text-muted">Built in</h2>
          <span className="rounded-full bg-surface px-1.5 text-[11px] font-[600] text-muted ring-1 ring-line">
            {builtInTemplates.length}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {builtInTemplates.map((template, index) => (
            <TemplateCard
              key={template.id}
              template={template}
              resume={resume}
              active={resume.meta.templateId === template.id}
              index={index}
              onUse={() => use(template)}
              onPreview={() => setPreviewing(template)}
              onEdit={() => setEditing({ template, copy: true })}
              onEditDocument={() => setDocumentEditing(template)}
              editLabel="Edit a copy"
            />
          ))}
        </div>

        <div className="mb-3 mt-8 flex items-center gap-2 px-0.5">
          <h2 className="text-[12px] font-[650] uppercase tracking-[0.1em] text-muted">Your templates</h2>
          <span className="rounded-full bg-surface px-1.5 text-[11px] font-[600] text-muted ring-1 ring-line">
            {custom.length}
          </span>
        </div>

        {custom.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
              <Sparkles className="size-5" />
            </span>
            <div>
              <p className="text-[14px] font-[600] text-ink">No custom templates yet</p>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted">
                Upload a screenshot or a PDF resume and a vision model will turn it into a template you can reuse.
              </p>
            </div>
            <Link to="/design">
              <Button size="sm">
                <Plus className="size-3.5" />
                Create one
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {custom.map((template, index) => (
              <TemplateCard
                key={template.id}
                template={template}
                resume={resume}
                active={resume.meta.templateId === template.id}
                index={index}
                onUse={() => use(template)}
                onPreview={() => setPreviewing(template)}
                onEdit={() => setEditing({ template, copy: false })}
                onEditDocument={() => setDocumentEditing(template)}
                onDelete={() => setDeleting(template)}
                onExport={() =>
                  downloadFile(`${fileSafeName(template.name, 'template')}.json`, JSON.stringify(template, null, 2))
                }
              />
            ))}
          </div>
        )}
      </div>

      {previewing ? (
        <TemplatePreviewModal
          template={previewing}
          resume={resume}
          onClose={() => setPreviewing(null)}
          onEdit={() => {
            const target = previewing
            setPreviewing(null)
            setEditing({ template: target, copy: target.builtIn })
          }}
          onEditDocument={() => {
            const target = previewing
            setPreviewing(null)
            setDocumentEditing(target)
          }}
          onUse={() => {
            use(previewing)
            setPreviewing(null)
          }}
        />
      ) : null}

      {documentEditing ? (
        <DocumentEditorModal
          template={documentEditing}
          resume={resume}
          onClose={() => setDocumentEditing(null)}
          onUse={() => {
            const target = documentEditing
            setDocumentEditing(null)
            use(target)
          }}
        />
      ) : null}

      {editing ? (
        <TemplateEditorModal
          template={editing.copy ? { ...editing.template, name: `${editing.template.name} (custom)` } : editing.template}
          copy={editing.copy}
          resume={resume}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            if (editing.copy) {
              // Built-ins stay pristine: editing one saves an editable copy to Your templates.
              const created = add({
                name: patch.name,
                blurb: editing.template.blurb,
                html: patch.html,
                css: patch.css,
                hasSidebar: editing.template.hasSidebar,
                supportsPhoto: editing.template.supportsPhoto,
                shortSocialLinks: editing.template.shortSocialLinks,
                defaults: editing.template.defaults,
                sectionLabels: editing.template.sectionLabels,
                sidebarDefaults: editing.template.sidebarDefaults,
              })
              if (resume.meta.templateId === editing.template.id) {
                update((draft) => applyTemplate(draft, created))
              }
              toast.success('Saved to Your templates', 'Edit or export your copy any time.')
            } else {
              updateTemplate(editing.template.id, patch)
              toast.success('Template updated')
            }
            setEditing(null)
          }}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete this template?"
        description={
          <>
            <span className="font-[600] text-ink">{deleting?.name}</span> will be removed from this browser. Export it
            first if you want to keep it.
          </>
        }
        confirmLabel="Delete template"
        onConfirm={() => {
          if (!deleting) return
          remove(deleting.id)
          if (resume.meta.templateId === deleting.id) {
            update((draft) => applyTemplate(draft, builtInTemplates[0]))
          }
          toast.success('Template deleted')
        }}
      />
    </div>
  )
}

function TemplateCard({
  template,
  resume,
  active,
  index,
  onUse,
  onPreview,
  onEdit,
  onEditDocument,
  onDelete,
  onExport,
  editLabel = 'Edit template',
}: {
  template: ResumeTemplate
  resume: ReturnType<typeof useResume>
  active: boolean
  index: number
  onUse: () => void
  onPreview: () => void
  onEdit?: () => void
  onEditDocument?: () => void
  onDelete?: () => void
  onExport?: () => void
  editLabel?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2), ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'card group flex flex-col overflow-hidden p-3 transition-[border-color,box-shadow]',
        active ? 'border-accent/60 ring-1 ring-accent/25' : 'hover:border-line-strong',
      )}
    >
      <button
        type="button"
        onClick={onPreview}
        className="relative block w-full overflow-hidden rounded-xl"
        aria-label={`Preview ${template.name}`}
      >
        <div className="flex justify-center bg-bg/60 p-2">
          <TemplateThumb template={template} resume={resume} width={THUMB_WIDTH} />
        </div>
        <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/15 group-hover:opacity-100">
          <span className="rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-[600] text-neutral-900 shadow-sm">
            Preview
          </span>
        </span>
      </button>

      <div className="mt-3 flex items-start justify-between gap-2 px-0.5">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[13.5px] font-[600] text-ink">
            <span className="truncate">{template.name}</span>
            {active ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-accent-soft px-1.5 py-px text-[10px] font-[650] uppercase text-accent">
                <Check className="size-2.5" /> In use
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-muted">{template.blurb}</p>
        </div>
        {onEdit || onEditDocument || onDelete ? (
          <Popover
            align="end"
            trigger={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-label="Template actions"
                className="grid size-7 shrink-0 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink"
              >
                <MoreHorizontal className="size-4" />
              </button>
            )}
          >
            {({ close }) => (
              <div className="w-48">
                {onEditDocument ? (
                  <MenuItem
                    icon={<PencilLine className="size-3.5" />}
                    onClick={() => {
                      onEditDocument()
                      close()
                    }}
                  >
                    Edit as document
                  </MenuItem>
                ) : null}
                {onEdit ? (
                  <MenuItem
                    icon={<Code2 className="size-3.5" />}
                    onClick={() => {
                      onEdit()
                      close()
                    }}
                  >
                    {editLabel}
                  </MenuItem>
                ) : null}
                {onExport ? (
                  <MenuItem
                    icon={<Download className="size-3.5" />}
                    onClick={() => {
                      onExport()
                      close()
                    }}
                  >
                    Export JSON
                  </MenuItem>
                ) : null}
                {onDelete ? (
                  <MenuItem
                    icon={<Trash2 className="size-3.5" />}
                    onClick={() => {
                      onDelete()
                      close()
                    }}
                  >
                    Delete
                  </MenuItem>
                ) : null}
              </div>
            )}
          </Popover>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" variant={active ? 'secondary' : 'primary'} className="flex-1" onClick={onUse}>
          {active ? 'Selected' : 'Use template'}
        </Button>
        {onEditDocument ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={onEditDocument}
            aria-label={`Edit ${template.name} as a document`}
            title="Edit as a document"
            data-testid={`template-document-${template.id}`}
            className="px-2.5"
          >
            <PencilLine className="size-3.5" />
          </Button>
        ) : null}
        {onEdit ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={onEdit}
            aria-label={`${editLabel}: ${template.name}`}
            data-testid={`template-edit-${template.id}`}
          >
            <Pencil className="size-3.5" />
            {editLabel}
          </Button>
        ) : null}
      </div>
    </motion.div>
  )
}

function TemplatePreviewModal({
  template,
  resume,
  onClose,
  onEdit,
  onEditDocument,
  onUse,
}: {
  template: ResumeTemplate
  resume: ReturnType<typeof useResume>
  onClose: () => void
  onEdit: () => void
  onEditDocument: () => void
  onUse: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title={template.name}
      description={template.blurb}
      width="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" onClick={onEdit} data-testid="template-preview-edit">
            <Pencil className="size-4" />
            {template.builtIn ? 'Edit a copy' : 'Edit template'}
          </Button>
          <Button variant="secondary" onClick={onEditDocument} data-testid="template-preview-document">
            <PencilLine className="size-4" />
            Edit as document
          </Button>
          <Button onClick={onUse}>
            <Check className="size-4" />
            Use this template
          </Button>
        </>
      }
    >
      <div className="flex justify-center rounded-2xl bg-bg p-4">
        <TemplateThumb template={template} resume={resume} width={Math.min(520, THUMB_WIDTH * 2)} />
      </div>
    </Modal>
  )
}

function TemplateEditorModal({
  template,
  copy,
  resume,
  onClose,
  onSave,
}: {
  template: ResumeTemplate
  copy: boolean
  resume: ReturnType<typeof useResume>
  onClose: () => void
  onSave: (patch: { name: string; html: string; css: string }) => void
}) {
  const [name, setName] = useState(template.name)
  const [html, setHtml] = useState(template.html)
  const [css, setCss] = useState(template.css)
  const [tab, setTab] = useState<'html' | 'css'>('css')
  const debouncedHtml = useDebouncedValue(html, 350)
  const debouncedCss = useDebouncedValue(css, 350)
  const spacingFix = useMemo(() => fixSeparatorSpacing(css), [css])

  const document = useMemo(
    () =>
      buildResumeDocument({
        resume: {
          ...(resume.basics.fullName ? resume : sampleResume),
          meta: {
            ...resume.meta,
            templateId: template.id,
            theme: { ...resume.meta.theme, ...template.defaults, fitToOnePage: true },
            sidebarSections: template.hasSidebar
              ? (template.sidebarDefaults ??
                (resume.meta.sidebarSections.length ? resume.meta.sidebarSections : ['skills', 'certifications', 'languages']))
              : [],
          },
        },
        templateHtml: debouncedHtml,
        templateCss: debouncedCss,
        fontHrefs: RESUME_FONT_HREFS,
        sectionLabels: template.sectionLabels,
        supportsPhoto: template.supportsPhoto,
        shortSocialLinks: template.shortSocialLinks,
      }),
    [resume, template, debouncedHtml, debouncedCss],
  )

  const missingPlaceholders = !/{{main}}|{{sidebar}}/.test(html)

  return (
    <Modal
      open
      onClose={onClose}
      title={copy ? 'Edit a copy' : 'Edit template'}
      description={
        copy
          ? 'Saving creates your own editable copy in Your templates, so the built-in stays untouched. HTML uses {{header}}, {{summary}}, {{sidebar}}, {{main}} and {{footer}} placeholders.'
          : 'Change the name, HTML or CSS and watch the preview update. HTML uses {{header}}, {{summary}}, {{sidebar}}, {{main}} and {{footer}} placeholders.'
      }
      width="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onSave({ name: name.trim() || template.name, html, css })} disabled={missingPlaceholders}>
            {copy ? 'Save copy' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Input value={name} onChange={(event) => setName(event.target.value)} className="mb-3 h-9 text-[13px]" />
          <div className="flex items-center justify-between gap-2">
            <Segmented
              value={tab}
              onChange={setTab}
              size="sm"
              options={[
                { value: 'html', label: 'HTML' },
                { value: 'css', label: 'CSS' },
              ]}
            />
            {tab === 'css' ? (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  if (!spacingFix.changes) return
                  setCss(spacingFix.css)
                  toast.success(
                    `Fixed ${spacingFix.changes} separator${spacingFix.changes === 1 ? '' : 's'}`,
                    'Added a space after commas/semicolons in CSS content.',
                  )
                }}
                disabled={spacingFix.changes === 0}
                title="Add a space after comma and semicolon separators in CSS content values"
                data-testid="template-fix-spacing"
              >
                <Wand2 className="size-3" />
                Fix comma spacing
              </Button>
            ) : null}
          </div>
          <div className="mt-2">
            {tab === 'html' ? (
              <Textarea
                value={html}
                onChange={(event) => setHtml(event.target.value)}
                spellCheck={false}
                className="h-[340px] resize-none font-mono text-[11.5px] leading-relaxed"
              />
            ) : (
              <Textarea
                value={css}
                onChange={(event) => setCss(event.target.value)}
                spellCheck={false}
                className="h-[340px] resize-none font-mono text-[11.5px] leading-relaxed"
              />
            )}
          </div>
          {tab === 'css' ? (
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Tip: separators are written in CSS with <code className="font-mono">{`content: ', '`}</code> (note the
              space). Use <span className="font-[600] text-ink-soft">Fix comma spacing</span> to repair commas that
              are missing one.
            </p>
          ) : null}
          {missingPlaceholders ? (
            <p className="mt-2 text-[11.5px] text-danger">
              The HTML must include a <code className="font-mono">{'{{main}}'}</code> or{' '}
              <code className="font-mono">{'{{sidebar}}'}</code> placeholder.
            </p>
          ) : null}
        </div>
        <div className="min-w-0 overflow-auto rounded-2xl bg-bg p-3">
          <div className="mx-auto w-fit">
            <ResumeFrame document={document} scale={0.44} guides={false} />
          </div>
        </div>
      </div>
    </Modal>
  )
}

function DocumentEditorModal({
  template,
  resume,
  onClose,
  onUse,
}: {
  template: ResumeTemplate
  resume: ReturnType<typeof useResume>
  onClose: () => void
  onUse: () => void
}) {
  const update = useResumeStore((state) => state.update)
  const frameRef = useRef<DocumentFrameHandle>(null)
  const [pdfState, setPdfState] = useState<PdfExportState>('idle')

  // Freeze the rendered document for the lifetime of the modal. Inline edits
  // update the DOM directly, so reloading the iframe on every keystroke would
  // steal the caret and lose focus.
  const [initialDocument] = useState(() => {
    const previewResume = {
      ...resume,
      meta: {
        ...resume.meta,
        templateId: template.id,
        theme: { ...resume.meta.theme, ...template.defaults, fitToOnePage: true },
        sidebarSections: template.hasSidebar
          ? (template.sidebarDefaults ??
            (resume.meta.sidebarSections.length
              ? resume.meta.sidebarSections
              : ['skills', 'certifications', 'languages']))
          : [],
      },
    }
    return buildResumeDocument({
      resume: previewResume,
      templateHtml: template.html,
      templateCss: template.css,
      fontHrefs: RESUME_FONT_HREFS,
      sectionLabels: template.sectionLabels,
      supportsPhoto: template.supportsPhoto,
      shortSocialLinks: template.shortSocialLinks,
    })
  })

  const commit = (path: string, value: string, kind: DocumentEditKind) => {
    update((draft) => applyDocumentEdit(draft, path, value, kind))
  }

  const close = () => {
    frameRef.current?.commitAll()
    onClose()
  }

  const applyAndUse = () => {
    frameRef.current?.commitAll()
    onUse()
  }

  const download = async () => {
    const frame = frameRef.current
    if (!frame || pdfState === 'working') return
    frame.commitAll()
    setPdfState('working')
    const result = await exportPdf(
      frame.getDocumentHtml(),
      resumeDocumentTitle(useResumeStore.getState().resume),
    )
    if (result.ok) {
      setPdfState('downloaded')
      toast.success('PDF downloaded', 'Your edited document was exported as an A4 PDF.')
    } else {
      setPdfState('error')
      toast.error('PDF export failed', result.error)
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title={`${template.name} — edit as document`}
      description="Click any text on the page to edit it like a document. Changes are saved to your resume as you go, then download the result as a PDF."
      width="xl"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Close
          </Button>
          <Button
            variant="secondary"
            onClick={() => void download()}
            loading={pdfState === 'working'}
            data-testid="document-editor-download-pdf"
          >
            <Download className="size-4" />
            Download PDF
          </Button>
          <Button onClick={applyAndUse} data-testid="document-editor-use-template">
            <Check className="size-4" />
            Use this template
          </Button>
        </>
      }
    >
      <div className="rounded-2xl bg-bg p-3 sm:p-5">
        <DocumentFrame ref={frameRef} document={initialDocument} onFieldCommit={commit} />
      </div>
    </Modal>
  )
}
