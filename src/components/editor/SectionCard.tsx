import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Eye, EyeOff, PanelLeft, ArrowUp, ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SectionId } from '@/lib/schema'
import { Switch } from '@/components/ui/primitives'

export function SectionCard({
  id,
  title,
  icon,
  count,
  hidden,
  onToggleHidden,
  sidebar,
  inSidebar,
  onToggleSidebar,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  defaultOpen,
  children,
}: {
  id: SectionId
  title: string
  icon: ReactNode
  count?: string
  hidden: boolean
  onToggleHidden: () => void
  sidebar?: boolean
  inSidebar?: boolean
  onToggleSidebar?: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen ?? false)

  return (
    <section
      id={`section-${id}`}
      className={cn(
        'card overflow-hidden transition-[opacity,border-color]',
        hidden && 'border-dashed opacity-75',
      )}
    >
      <div className="flex items-center gap-1 px-3 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-1 text-left"
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-bg text-muted">{icon}</span>
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="truncate text-[13.5px] font-[600] text-ink">{title}</span>
              {hidden ? (
                <span className="rounded-full bg-bg px-1.5 py-px text-[10px] font-[600] uppercase tracking-wide text-muted">
                  hidden
                </span>
              ) : null}
              {sidebar && inSidebar && !hidden ? (
                <span className="rounded-full bg-accent-soft px-1.5 py-px text-[10px] font-[600] uppercase tracking-wide text-accent">
                  sidebar
                </span>
              ) : null}
            </span>
            {count ? <span className="mt-0.5 block text-[11.5px] text-muted">{count}</span> : null}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          {sidebar && onToggleSidebar ? (
            <HeaderButton
              label={inSidebar ? 'Move to main column' : 'Pin to sidebar'}
              onClick={onToggleSidebar}
              active={inSidebar}
            >
              <PanelLeft className="size-3.5" />
            </HeaderButton>
          ) : null}
          <HeaderButton label="Move up" onClick={onMoveUp} disabled={!canMoveUp}>
            <ArrowUp className="size-3.5" />
          </HeaderButton>
          <HeaderButton label="Move down" onClick={onMoveDown} disabled={!canMoveDown}>
            <ArrowDown className="size-3.5" />
          </HeaderButton>
          <HeaderButton
            label={hidden ? 'Show section' : 'Hide section'}
            onClick={onToggleHidden}
            active={hidden}
          >
            {hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          </HeaderButton>
          <HeaderButton label={open ? 'Collapse' : 'Expand'} onClick={() => setOpen((value) => !value)}>
            <ChevronDown className={cn('size-4 transition-transform duration-200', open && 'rotate-180')} />
          </HeaderButton>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-line/70">
              <div className="flex items-center justify-between gap-3 bg-bg/50 px-3.5 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Switch
                    size="sm"
                    checked={!hidden}
                    onChange={onToggleHidden}
                    label={hidden ? `Show ${title} section` : `Hide ${title} section`}
                  />
                  <span className="truncate text-[12px] font-[550] text-ink">
                    {hidden ? 'Hidden from resume' : 'Shown in resume'}
                  </span>
                </div>
                <span className="hidden shrink-0 text-[11px] text-muted sm:inline">
                  {hidden ? 'Turn on to restore' : 'Turn off to leave out of the PDF'}
                </span>
              </div>
              <div className="border-t border-line/50 px-3.5 pb-4 pt-3.5">{children}</div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}

function HeaderButton({
  children,
  label,
  onClick,
  disabled,
  active,
}: {
  children: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid size-7 place-items-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-30',
        active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-bg hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}
