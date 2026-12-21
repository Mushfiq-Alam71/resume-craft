import { Minus, Plus, Maximize2, Download, AlertTriangle, PencilLine, Shrink } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { useAppStore } from '@/lib/app-store'
import type { PdfExportState } from '@/lib/export-pdf'
import { cn } from '@/lib/utils'
import {
  A4_WIDTH_PX,
  ResumeFrame,
  type ResumeFrameHandle,
  type ResumeFrameMetrics,
} from '@/components/preview/ResumeFrame'
import { Button } from '@/components/ui/primitives'

export function PreviewPane({
  document,
  frameRef,
  className,
  onEdit,
  onDownloadPdf,
  pdfState = 'idle',
}: {
  document: string
  frameRef: RefObject<ResumeFrameHandle | null>
  className?: string
  onEdit?: () => void
  onDownloadPdf?: () => void
  pdfState?: PdfExportState
}) {
  const zoom = useAppStore((state) => state.zoom)
  const setZoom = useAppStore((state) => state.setZoom)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(900)
  const [pages, setPages] = useState(1)
  const [fit, setFit] = useState(1)
  const handleMetrics = useCallback((metrics: ResumeFrameMetrics) => {
    setPages(metrics.pages)
    setFit(metrics.fit)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (width) setContainerWidth(width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const fitScale = Math.min(1, (containerWidth - 56) / A4_WIDTH_PX)
  const scale = Math.max(0.3, Math.min(1.6, fitScale * zoom))

  return (
    <div className={cn('flex min-h-0 min-w-0 flex-col', className)}>
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface/60 px-3 backdrop-blur">
        <div className="flex items-center gap-1">
          {onEdit ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="mr-1 xl:hidden"
              aria-label="Back to editing"
            >
              <PencilLine className="size-3.5" />
              Edit
            </Button>
          ) : null}
          <button
            type="button"
            onClick={() => setZoom(Math.max(0.5, Number((zoom - 0.1).toFixed(2))))}
            className="grid size-7 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink"
            aria-label="Zoom out"
          >
            <Minus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Fit to width"
            className="min-w-12 rounded-md px-1 py-1 text-[11.5px] font-[600] tabular-nums text-ink-soft transition hover:bg-bg"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom(Math.min(1.6, Number((zoom + 0.1).toFixed(2))))}
            className="grid size-7 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink"
            aria-label="Zoom in"
          >
            <Plus className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="grid size-7 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink"
            aria-label="Fit to width"
          >
            <Maximize2 className="size-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {fit < 0.995 ? (
            <span
              title={`Scaled to ${Math.round(fit * 100)}% so everything stays on one A4 page. Turn off in Style → Fit to one page.`}
              className="hidden items-center gap-1 rounded-full bg-accent-soft px-2 py-1 text-[11px] font-[550] text-accent sm:inline-flex"
            >
              <Shrink className="size-3" />
              Auto-fit {Math.round(fit * 100)}%
            </span>
          ) : null}
          {pages > 1 ? (
            <span
              title="Content runs onto another page. Lower Font size / Line height in Style, trim content, or enable Fit to one page."
              className="flex items-center gap-1 rounded-full bg-warning-soft px-2 py-1 text-[11px] font-[550] text-warning"
            >
              <AlertTriangle className="size-3" />
              {pages} pages
            </span>
          ) : (
            <span className="rounded-full border border-line bg-surface px-2 py-1 text-[11px] font-[550] text-muted">
              A4 · 1 page
            </span>
          )}
          <Button
            id="download-pdf-preview"
            data-testid="download-pdf-preview"
            data-pdf-state={pdfState}
            size="sm"
            variant="secondary"
            loading={pdfState === 'working'}
            onClick={onDownloadPdf}
            aria-label="Download PDF"
          >
            <Download className="size-3.5" />
            PDF
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 overflow-auto bg-[radial-gradient(circle_at_1px_1px,var(--line)_1px,transparent_0)] [background-size:18px_18px]"
      >
        <div className="flex min-h-full w-full justify-center px-7 py-8">
          <ResumeFrame ref={frameRef} document={document} scale={scale} onMetrics={handleMetrics} />
        </div>
      </div>
    </div>
  )
}
