import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { exportPdf as downloadPdf } from '@/lib/export-pdf'

export const A4_WIDTH_PX = 793.7
export const A4_HEIGHT_PX = 1122.52

export type ResumeFrameHandle = {
  print: () => Promise<void>
  /** Renders an exact-A4 PDF locally and downloads it. Returns false if unavailable. */
  exportPdf: () => Promise<boolean>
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

/** Never auto-shrink below this — beyond it the text is too small to read. */
const MIN_AUTO_FIT = 0.6

/**
 * Applies "fit to one page" inside the iframe document. The page is zoomed down
 * while its width/min-height grow inversely (see BASE_CSS), so the sheet still
 * fills exactly one A4 page after scaling. Returns the chosen scale.
 */
function applyAutoFit(root: HTMLElement, doc: Document): { fit: number; natural: number } {
  root.removeAttribute('data-fit')
  root.style.removeProperty('--fit')
  if (!root.hasAttribute('data-autofit')) {
    root.removeAttribute('data-measure')
    return { fit: 1, natural: 0 }
  }
  const page = doc.querySelector<HTMLElement>('.page')
  if (!page) return { fit: 1, natural: 0 }

  // data-measure releases the 297mm floor, so the page box hugs its content.
  // It stays set through the search: each candidate is measured as the scaled
  // content height (width grows inversely while body zoom shrinks the result).
  root.setAttribute('data-measure', '1')
  const natural = page.getBoundingClientRect().height
  if (natural <= A4_HEIGHT_PX + 0.5) {
    root.removeAttribute('data-measure')
    return { fit: 1, natural }
  }

  root.setAttribute('data-fit', '1')
  let lo = MIN_AUTO_FIT
  let hi = 1
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2
    root.style.setProperty('--fit', String(mid))
    const height = page.getBoundingClientRect().height
    if (height <= A4_HEIGHT_PX - 0.5) lo = mid
    else hi = mid
  }
  const fit = Math.max(MIN_AUTO_FIT, Math.floor(lo * 1000) / 1000)
  root.removeAttribute('data-measure')
  root.style.setProperty('--fit', String(fit))
  return { fit, natural }
}

/**
 * Renders the resume document in an isolated iframe so nothing from the app's
 * CSS can leak into print output — and so `print()` targets only the resume.
 */
export const ResumeFrame = forwardRef<ResumeFrameHandle, ResumeFrameProps>(function ResumeFrame(
  { document, scale = 1, guides = true, className, onMetrics },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT_PX)

  const measure = useCallback(() => {
    const frame = iframeRef.current
    const doc = frame?.contentDocument
    if (!doc) return
    const run = () => {
      const root = doc.documentElement
      if (!root) return
      const { fit, natural } = applyAutoFit(root, doc)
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
      // Keep the preview from navigating away when a link is clicked.
      doc.addEventListener('click', (event) => {
        const anchor = (event.target as Element | null)?.closest?.('a')
        if (anchor) event.preventDefault()
      })
    }
    measure()
  }, [measure])

  useEffect(() => {
    measure()
  }, [document, measure])

  useImperativeHandle(ref, () => ({
    print: async () => {
      const preview = iframeRef.current
      const previewWin = preview?.contentWindow
      const previewDoc = preview?.contentDocument
      if (!previewWin || !previewDoc) return
      try {
        await previewDoc.fonts.ready
      } catch {
        /* ignore */
      }
      // Make sure auto-fit reflects the final fonts before printing.
      measure()

      // Printing the preview iframe directly makes the browser apply its own
      // paper size/margins (US Letter by default on many systems), which centres
      // the A4 sheet and leaves white bars down both sides. Re-mount the settled
      // document as a top-level frame instead: its own `@page { size: 210mm
      // 297mm; margin: 0 }` then controls the physical sheet. The print-only CSS
      // in index.css hides the app and sizes this frame to a single A4 page.
      const settle = () => new Promise((resolve) => window.setTimeout(resolve, 80))
      const html = `<!doctype html>${previewDoc.documentElement.outerHTML}`
      const printFrame = window.document.createElement('iframe')
      printFrame.className = 'rc-print-frame'
      printFrame.setAttribute('aria-hidden', 'true')
      printFrame.setAttribute('tabindex', '-1')
      printFrame.setAttribute('scrolling', 'no')
      printFrame.srcdoc = html

      let done = false
      let safety = 0
      const cleanup = () => {
        if (done) return
        done = true
        window.removeEventListener('afterprint', cleanup)
        window.clearTimeout(safety)
        printFrame.remove()
      }
      window.addEventListener('afterprint', cleanup)
      // Safety net if `afterprint` never fires (e.g. the dialog is dismissed).
      safety = window.setTimeout(cleanup, 5 * 60_000)
      window.document.body.appendChild(printFrame)

      await new Promise<void>((resolve) => {
        if (printFrame.contentDocument?.readyState === 'complete') resolve()
        else printFrame.addEventListener('load', () => resolve(), { once: true })
      })
      try {
        await printFrame.contentDocument?.fonts.ready
      } catch {
        /* ignore */
      }
      await settle()

      window.focus()
      window.print()
    },
    exportPdf: async () => {
      const doc = iframeRef.current?.contentDocument
      if (!doc) return false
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
