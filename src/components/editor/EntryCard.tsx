import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Shared shell for a single entry (job, degree, project…). */
export function EntryCard({
  children,
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
  removeLabel = 'Remove entry',
  className,
}: {
  children: ReactNode
  onMoveUp?: () => void
  onMoveDown?: () => void
  onRemove: () => void
  canMoveUp: boolean
  canMoveDown: boolean
  removeLabel?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'group relative rounded-xl border border-line bg-surface p-3 transition-colors hover:border-line-strong/80',
        className,
      )}
    >
      <div className="absolute right-2 top-2 flex items-center gap-0.5 rounded-lg bg-surface/90 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <IconAction label="Move up" onClick={onMoveUp} disabled={!canMoveUp}>
          <ArrowUp className="size-3.5" />
        </IconAction>
        <IconAction label="Move down" onClick={onMoveDown} disabled={!canMoveDown}>
          <ArrowDown className="size-3.5" />
        </IconAction>
        <IconAction label={removeLabel} onClick={onRemove} danger>
          <Trash2 className="size-3.5" />
        </IconAction>
      </div>
      {children}
    </div>
  )
}

function IconAction({
  children,
  label,
  onClick,
  disabled,
  danger,
}: {
  children: ReactNode
  label: string
  onClick?: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'grid size-7 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink disabled:pointer-events-none disabled:opacity-35',
        danger && 'hover:bg-danger-soft hover:text-danger',
      )}
    >
      {children}
    </button>
  )
}
