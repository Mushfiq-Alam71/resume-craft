import { ChevronDown, LayoutTemplate, Palette, Pencil, PencilLine, RotateCcw, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useResume, useResumeStore } from '@/lib/store'
import { useTemplateStore } from '@/lib/template-store'
import { builtInTemplates } from '@/templates'
import { ACCENT_PRESETS, FONT_OPTIONS } from '@/lib/render'
import { applyTemplate } from '@/lib/apply-template'
import { cn } from '@/lib/utils'
import { Button, Slider, Switch } from '@/components/ui/primitives'
import { MenuItem, Popover } from '@/components/ui/overlays'

export function TemplateButton({ id, testId = 'template-picker' }: { id?: string; testId?: string }) {
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const custom = useTemplateStore((state) => state.custom)
  const templates = [...builtInTemplates, ...custom]
  const current = templates.find((t) => t.id === resume.meta.templateId) ?? templates[0]

  return (
    <Popover
      label="Choose template"
      align="start"
      trigger={({ toggle, open }) => (
        <Button
          id={id}
          data-testid={testId}
          data-template-id={current.id}
          variant="secondary"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-label="Choose template"
          className="gap-1.5"
        >
          <LayoutTemplate className="size-3.5 text-muted" />
          <span className="max-w-32 truncate">{current.name}</span>
          <ChevronDown className={cn('size-3.5 text-muted transition-transform', open && 'rotate-180')} />
        </Button>
      )}
    >
      {({ close }) => (
        <div className="w-64">
          <p className="px-2.5 pb-1.5 pt-1 text-[10.5px] font-[650] uppercase tracking-[0.1em] text-muted">Template</p>
          <div className="flex flex-col gap-0.5">
            {templates.map((template) => (
              <MenuItem
                key={template.id}
                data-testid={`template-option-${template.id}`}
                data-template-id={template.id}
                active={template.id === current.id}
                onClick={() => {
                  update((draft) => applyTemplate(draft, template))
                  close()
                }}
                icon={
                  <span
                    className="size-3 rounded-full ring-1 ring-black/10"
                    style={{ background: template.defaults?.accent ?? '#94a3b8' }}
                  />
                }
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate">{template.name}</span>
                  {!template.builtIn ? (
                    <span className="rounded bg-bg px-1 text-[9.5px] font-[650] uppercase text-muted">custom</span>
                  ) : null}
                </span>
              </MenuItem>
            ))}
          </div>
          <div className="my-1.5 h-px bg-line" />
          <Link
            to={`/templates?document=${encodeURIComponent(current.id)}`}
            onClick={close}
            data-testid="edit-current-document"
            className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-[550] text-ink-soft hover:bg-bg hover:text-ink"
          >
            <PencilLine className="size-3.5" />
            Edit as document
          </Link>
          <Link
            to={`/templates?edit=${encodeURIComponent(current.id)}`}
            onClick={close}
            data-testid="edit-current-template"
            className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-[550] text-ink-soft hover:bg-bg hover:text-ink"
          >
            <Pencil className="size-3.5" />
            {current.builtIn ? 'Edit a copy of this template' : 'Edit this template'}
          </Link>
          <Link
            to="/templates"
            onClick={close}
            className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-[550] text-accent hover:bg-accent-soft"
          >
            <Sparkles className="size-3.5" />
            Browse templates
          </Link>
        </div>
      )}
    </Popover>
  )
}

export function StyleButton() {
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const custom = useTemplateStore((state) => state.custom)
  const templates = [...builtInTemplates, ...custom]
  const template = templates.find((t) => t.id === resume.meta.templateId)
  const theme = resume.meta.theme

  return (
    <Popover
      label="Resume style"
      align="end"
      className="w-[318px]"
      trigger={({ toggle, open }) => (
        <Button
          id="style-picker"
          data-testid="style-picker"
          variant="secondary"
          size="sm"
          onClick={toggle}
          aria-expanded={open}
          aria-label="Resume style"
        >
          <Palette className="size-3.5 text-muted" />
          Style
        </Button>
      )}
    >
      {() => (
        <div className="flex flex-col gap-4 p-2.5">
          <div>
            <p className="label">Typeface</p>
            <div className="grid grid-cols-3 gap-1.5">
              {FONT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => update((draft) => void (draft.meta.theme.font = option.value))}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-xl border px-2 py-2 transition',
                    theme.font === option.value
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line text-ink-soft hover:border-line-strong',
                  )}
                >
                  <span className="text-[15px] leading-none" style={{ fontFamily: option.preview }}>
                    Aa
                  </span>
                  <span className="text-[10.5px] font-[550]">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="label mb-0">Accent</p>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10.5px] uppercase text-muted">{theme.accent}</span>
                <label className="relative size-5 cursor-pointer overflow-hidden rounded-md ring-1 ring-inset ring-black/10">
                  <span className="absolute inset-0" style={{ background: theme.accent }} />
                  <input
                    type="color"
                    value={theme.accent}
                    aria-label="Custom accent colour"
                    onChange={(event) => update((draft) => void (draft.meta.theme.accent = event.target.value))}
                    className="absolute -left-2 -top-2 size-10 cursor-pointer opacity-0"
                  />
                </label>
              </div>
            </div>
            <div className="flex gap-1.5">
              {ACCENT_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Accent ${color}`}
                  onClick={() => update((draft) => void (draft.meta.theme.accent = color))}
                  className={cn(
                    'size-6 rounded-full ring-offset-2 transition hover:scale-110',
                    theme.accent === color ? 'ring-2 ring-accent ring-offset-[var(--elevated)]' : 'ring-1 ring-black/10',
                  )}
                  style={{ background: color }}
                />
              ))}
            </div>
          </div>

          <StyleSlider
            label="Font size"
            value={`${theme.fontSize.toFixed(1)}pt`}
            min={8.5}
            max={12.5}
            step={0.25}
            value2={theme.fontSize}
            onChange={(value) => update((draft) => void (draft.meta.theme.fontSize = value))}
          />
          <StyleSlider
            label="Line height"
            value={theme.lineHeight.toFixed(2)}
            min={1.25}
            max={1.7}
            step={0.05}
            value2={theme.lineHeight}
            onChange={(value) => update((draft) => void (draft.meta.theme.lineHeight = value))}
          />
          <StyleSlider
            label="Page margin"
            value={`${theme.margin}mm`}
            min={6}
            max={22}
            step={1}
            value2={theme.margin}
            onChange={(value) => update((draft) => void (draft.meta.theme.margin = value))}
          />

          <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-bg/50 px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[12px] font-[600] text-ink">Fit to one page</p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                If content spills over, shrink the whole sheet just enough to stay on one A4 page.
              </p>
            </div>
            <Switch
              size="sm"
              checked={theme.fitToOnePage}
              onChange={(checked) => update((draft) => void (draft.meta.theme.fitToOnePage = checked))}
              label="Fit to one page"
            />
          </div>

          <div className="flex items-center justify-between border-t border-line pt-4">
            <p className="text-[11px] leading-snug text-muted">
              {template?.hasSidebar ? 'Sections can be pinned to the sidebar.' : 'This template is single column.'}
            </p>
            <Button
              variant="ghost"
              size="xs"
              onClick={() =>
                update((draft) => {
                  Object.assign(draft.meta.theme, { fitToOnePage: true }, template?.defaults)
                })
              }
            >
              <RotateCcw className="size-3" />
              Reset
            </Button>
          </div>
        </div>
      )}
    </Popover>
  )
}

function StyleSlider({
  label,
  value,
  value2,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: string
  value2: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="label mb-0">{label}</span>
        <span className="text-[11px] font-[600] tabular-nums text-ink-soft">{value}</span>
      </div>
      <Slider value={value2} min={min} max={max} step={step} onChange={onChange} aria-label={label} />
    </div>
  )
}
