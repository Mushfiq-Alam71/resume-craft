import { useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Loader2, UploadCloud } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Dropzone({
  onFile,
  accept = '.pdf,.docx,.txt,.md,application/pdf',
  title = 'Drop your resume here',
  hint = 'PDF, DOCX or TXT · processed in your browser',
  icon,
  disabled,
  busy,
  className,
}: {
  onFile: (file: File) => void
  accept?: string
  title?: string
  hint?: string
  icon?: ReactNode
  disabled?: boolean
  busy?: boolean
  className?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [hover, setHover] = useState(false)

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    onFile(file)
  }

  return (
    <motion.div
      animate={{ scale: hover && !disabled ? 1.006 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn('relative', className)}
    >
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setHover(true)
        }}
        onDragLeave={() => setHover(false)}
        onDrop={(event) => {
          event.preventDefault()
          setHover(false)
          if (!disabled) handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'group relative w-full overflow-hidden rounded-2xl border-2 border-dashed p-10 text-center transition-colors duration-200',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-ring/40',
          hover
            ? 'border-accent/70 bg-accent-soft/50'
            : 'border-line-strong/70 bg-surface hover:border-accent/40 hover:bg-accent-soft/25',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.35]" aria-hidden />
        <div className="relative flex flex-col items-center gap-3">
          <motion.span
            animate={{ y: hover ? -3 : 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
            className={cn(
              'grid size-12 place-items-center rounded-2xl border border-line bg-elevated text-accent shadow-sm transition-colors',
              hover && 'border-accent/30',
            )}
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : icon ?? <UploadCloud className="size-5" />}
          </motion.span>
          <span className="text-[14px] font-[600] text-ink">{busy ? 'Reading the file…' : title}</span>
          <span className="text-[12px] text-muted">{busy ? 'Extracting text locally' : hint}</span>
          <span className="mt-1 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-[550] text-ink-soft">
            Choose a file
          </span>
        </div>
        {busy ? (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-accent/70"
          />
        ) : null}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
    </motion.div>
  )
}
