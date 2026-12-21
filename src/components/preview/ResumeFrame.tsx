import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { A4_HEIGHT_PX, A4_WIDTH_PX, fitDocumentToPage } from '@/lib/autofit'
import { exportPdf as downloadPdf, type PdfExportResult } from '@/lib/export-pdf'
import { cn } from '@/lib/utils'

export { A4_HEIGHT_PX, A4_WIDTH_PX }

export type ResumeFrameHandle = {
  /** Prints the settled document on the server and downloads the PDF. */
  exportPdf: () => Promise<PdfExportResult>
  /**
   * Resolves once the frame has loaded the expected document and its fonts are
   * ready. Automation relies on this before asking for a PDF.
   */
  whenReady: (expectedDocument?: string, timeoutMs?: number) => Promise<boolean>
  remeasure: () => void
}

export type ResumeFrameMetrics = {
  height: number
  pages: number
  /** Scale applied by auto-fit (1 = untouched). */
  fit: number
  /** Unscaled content height, useful for diagnostics. */
  naturalHeight: number
}

type ResumeFrameProps = {
  document: string
  scale?: number
  guides?: boolean
  className?: string
  onMetrics?: (metrics: ResumeFrameMetrics) => void
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

/**
 * Renders the resume document in an isolated iframe so nothing from the app's
 * CSS can leak into print output — and so the exported PDF uses only the
 * resume's own styles.
 */
export const ResumeFrame = forwardRef<ResumeFrameHandle, ResumeFrameProps>(function ResumeFrame(
  { document, scale = 1, guides = true, className, onMetrics },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT_PX)
  /** The exact `document` prop the iframe last finished loading. */
  const loadedRef = useRef<string | null>(null)

  const measure = useCallback(() => {
    const frame = iframeRef.current
    const doc = frame?.contentDocument
    if (!doc) return
    const run = () => {
      const root = doc.documentElement
      if (!root) return
      const { fit, natural } = fitDocumentToPage(doc)
      // When auto-fit zooms the body, root.scrollHeight is reported unscaled, so
      // measure the rendered sheet itself instead.
      const page = doc.querySelector<HTMLElement>('.page')
      const height = root.hasAttribute('data-fit') && page
        ? Math.max(A4_HEIGHT_PX, page.getBoundingClientRect().height)
        : Math.max(A4_HEIGHT_PX, root.scrollHeight, doc.body?.scrollHeight ?? 0)
      const rounded = Math.ceil(height)
      setContentHeight(rounded)
      // A couple of pixels of sub-pixel overflow should not be reported as a new page.
      const pages = Math.max(1, Math.ceil((rounded - 6) / A4_HEIGHT_PX))
      onMetrics?.({ height: rounded, pages, fit, naturalHeight: Math.ceil(natural) })
    }
    run()
    // Fonts can change the measured height after first paint.
    if (doc.fonts?.ready) {
      doc.fonts.ready.then(run).catch(() => {})
    }
  }, [onMetrics])

  const handleLoad = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (doc) {
      loadedRef.current = document
      // Keep the preview from navigating away when a link is clicked.
      doc.addEventListener('click', (event) => {
        const anchor = (event.target as Element | null)?.closest?.('a')
        if (anchor) event.preventDefault()
      })
    }
    measure()
  }, [document, measure])

  useEffect(() => {
    measure()
  }, [document, measure])

  useImperativeHandle(ref, () => ({
    exportPdf: async () => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) {
        return { ok: false, error: 'The preview is not ready yet. Try again in a moment.' } as PdfExportResult
      }
      try {
        await doc.fonts.ready
      } catch {
        /* ignore */
      }
      // Capture the settled document so the server renders the same one-page
      // auto-fitted layout you see in the preview.
      measure()
      const html = `<!doctype html>${doc.documentElement.outerHTML}`
      const name = (doc.title || 'resume').trim() || 'resume'
      return downloadPdf(html, name)
    },
    whenReady: async (expectedDocument?: string, timeoutMs = 15_000) => {
      const deadline = Date.now() + timeoutMs
      while (Date.now() < deadline) {
        const doc = iframeRef.current?.contentDocument
        const loaded = loadedRef.current
        const fresh = !expectedDocument || loaded === expectedDocument
        if (fresh && doc?.querySelector('.page')) {
          try {
            await doc.fonts.ready
          } catch {
            /* ignore */
          }
          measure()
          return true
        }
        await sleep(50)
      }
      return false
    },
    remeasure: measure,
  }))

  const pages = Math.max(1, Math.ceil((contentHeight - 6) / A4_HEIGHT_PX))

  return (
    <div
      className={cn('relative', className)}
      style={{ width: A4_WIDTH_PX * scale, height: contentHeight * scale }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left overflow-hidden bg-white shadow-page ring-1 ring-black/5"
        style={{ width: A4_WIDTH_PX, height: contentHeight, transform: `scale(${scale})` }}
      >
        <iframe
          ref={iframeRef}
          title="Resume preview"
          srcDoc={document}
          onLoad={handleLoad}
          sandbox="allow-same-origin allow-modals"
          className="block border-0 bg-white"
          style={{ width: A4_WIDTH_PX, height: contentHeight }}
        />
        {guides
          ? Array.from({ length: pages - 1 }, (_, index) => {
              const y = (index + 1) * A4_HEIGHT_PX
              return (
                <div key={index} className="pointer-events-none absolute inset-x-0 z-10" style={{ top: y }}>
                  <div className="h-px w-full bg-[repeating-linear-gradient(to_right,#9ca3af_0_6px,transparent_6px_12px)] opacity-80" />
                  <span className="absolute right-2 top-1 rounded-full bg-neutral-900/70 px-2 py-0.5 text-[10px] font-medium text-white">
                    Page {index + 2}
                  </span>
                </div>
              )
            })
          : null}
      </div>
    </div>
  )
})
