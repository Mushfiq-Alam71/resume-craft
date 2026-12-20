import { useEffect, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { cn, normalizeMonth } from '@/lib/utils'
import { AutoTextarea, Input } from '@/components/ui/primitives'

/* -------------------------------------------------------------------------- */
/*  MonthInput – free text that quietly normalises to YYYY-MM on blur          */
/* -------------------------------------------------------------------------- */

export function MonthInput({
  value,
  onChange,
  placeholder = 'Mar 2021',
  disabled,
  className,
  ariaLabel,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  ariaLabel?: string
}) {
  const [draft, setDraft] = useState(value)
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(value)
  }, [value])

  return (
    <Input
      aria-label={ariaLabel}
      value={draft}
      disabled={disabled}
      placeholder={placeholder}
      inputMode="text"
      autoComplete="off"
      className={cn('h-9 px-2.5 text-[13px]', className)}
      onFocus={() => (focused.current = true)}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        focused.current = false
        const next = normalizeMonth(draft)
        setDraft(next)
        if (next !== value) onChange(next)
      }}
    />
  )
}

/* -------------------------------------------------------------------------- */
/*  BulletList                                                                 */
/* -------------------------------------------------------------------------- */

export function BulletList({
  items,
  onChange,
  placeholder = 'Describe an outcome with a number in it…',
  addLabel = 'Add bullet',
}: {
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
  addLabel?: string
}) {
  const listRef = useRef<HTMLDivElement>(null)

  const focusBullet = (index: number) => {
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLTextAreaElement>(`[data-bullet="${index}"]`)
      el?.focus()
      el?.setSelectionRange(el.value.length, el.value.length)
    })
  }

  const addAfter = (index: number) => {
    const next = [...items]
    next.splice(index + 1, 0, '')
    onChange(next)
    focusBullet(index + 1)
  }

  const removeAt = (index: number) => {
    const next = items.filter((_, i) => i !== index)
    onChange(next)
    if (index > 0) focusBullet(index - 1)
  }

  return (
    <div ref={listRef} className="flex flex-col gap-0.5">
      {items.map((item, index) => (
        <div key={index} className="group/bullet flex items-start gap-1.5">
          <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-line-strong" aria-hidden />
          <AutoTextarea
            ghost
            data-bullet={index}
            value={item}
            placeholder={placeholder}
            className="min-w-0 flex-1 py-1.5 text-[13.5px] leading-relaxed"
            onChange={(event) => {
              const next = [...items]
              next[index] = event.target.value
              onChange(next)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                addAfter(index)
              }
              if (event.key === 'Backspace' && item === '' && items.length > 1) {
                event.preventDefault()
                removeAt(index)
              }
            }}
          />
          <button
            type="button"
            aria-label="Remove bullet"
            onClick={() => removeAt(index)}
            className="mt-1 grid size-6 shrink-0 place-items-center rounded-md text-muted opacity-0 transition hover:bg-bg hover:text-danger focus-visible:opacity-100 group-hover/bullet:opacity-100"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => {
          onChange([...items, ''])
          focusBullet(items.length)
        }}
        className="mt-1 flex w-fit items-center gap-1 rounded-md px-1.5 py-1 text-[12px] font-[550] text-muted transition hover:bg-bg hover:text-accent"
      >
        <Plus className="size-3.5" />
        {addLabel}
      </button>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  TagInput – comma separated list stored as an array                         */
/* -------------------------------------------------------------------------- */

export function TagInput({
  items,
  onChange,
  placeholder = 'TypeScript, React, Figma',
  className,
  ariaLabel,
}: {
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
  className?: string
  ariaLabel?: string
}) {
  const [draft, setDraft] = useState(items.join(', '))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(items.join(', '))
  }, [items])

  return (
    <Input
      aria-label={ariaLabel}
      value={draft}
      placeholder={placeholder}
      className={cn('h-9 px-2.5 text-[13px]', className)}
      onFocus={() => (focused.current = true)}
      onChange={(event) => {
        setDraft(event.target.value)
        onChange(
          event.target.value
            .split(',')
            .map((tag) => tag.trim())
            .filter((tag) => tag.length > 0),
        )
      }}
      onBlur={() => {
        focused.current = false
        setDraft(items.join(', '))
      }}
    />
  )
}
