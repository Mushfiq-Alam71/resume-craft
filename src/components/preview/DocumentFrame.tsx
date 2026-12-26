import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { A4_HEIGHT_PX, A4_WIDTH_PX, fitDocumentToPage } from '@/lib/autofit'
import type { DocumentEditKind } from '@/lib/document-edit'
import { cn } from '@/lib/utils'

export type DocumentFrameHandle = {
  /** Persist any unsaved inline edits into the resume store. */
  commitAll: () => void
  /** Serialize the edited document (without editor overlays) for PDF export. */
  getDocumentHtml: () => string
}

type DocumentFrameProps = {
  /** Snapshot rendered once while the editor is open. */
  document: string
  onFieldCommit?: (path: string, value: string, kind: DocumentEditKind) => void
  className?: string
}

const EDIT_STYLE = `
[data-edit] { cursor: text; outline: none; border-radius: 2px; transition: box-shadow 0.12s ease, background-color 0.12s ease; }
[data-edit]:hover { box-shadow: 0 0 0 1.5px rgba(37, 99, 235, 0.5); }
[data-edit]:focus { box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.85); background-color: rgba(37, 99, 235, 0.06); }
`

/**
 * Renders a resume document in an isolated iframe and turns every annotated
 * text node (`data-edit`) into an inline contenteditable field. This gives the
 * "edit the template like a document" experience while keeping changes mapped
 * to the structured resume.
 */
export const DocumentFrame = forwardRef<DocumentFrameHandle, DocumentFrameProps>(function DocumentFrame(
  { document, onFieldCommit, className },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const commitRef = useRef(onFieldCommit)
  commitRef.current = onFieldCommit
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT_PX)
  const [scale, setScale] = useState(1)
  const rafRef = useRef<number | null>(null)

  const measure = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return
    const root = doc.documentElement
    if (!root) return
    // Use the same one-page auto-fit as the preview/PDF export, so the page you
    // edit looks like the page that gets printed.
    fitDocumentToPage(doc)
    const page = doc.querySelector<HTMLElement>('.page')
    const height =
      root.hasAttribute('data-fit') && page
        ? Math.max(A4_HEIGHT_PX, page.getBoundingClientRect().height)
        : Math.max(A4_HEIGHT_PX, root.scrollHeight, doc.body?.scrollHeight ?? 0)
    setContentHeight(Math.ceil(height))
  }, [])

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      measure()
    })
  }, [measure])

  const commitElement = useCallback((el: HTMLElement) => {
    if (el.dataset.dirty !== 'true') return
    const path = el.dataset.edit
    const onCommit = commitRef.current
    if (!path || !onCommit) return
    delete el.dataset.dirty
    const multiline = el.dataset.editMultiline === 'true'
    const kind: DocumentEditKind = multiline
      ? 'multiline'
      : el.dataset.editType === 'dates'
        ? 'dates'
        : el.dataset.editType === 'month'
          ? 'month'
          : 'single'
    onCommit(path, el.innerText ?? el.textContent ?? '', kind)
  }, [])

  const commitAll = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return
    doc.querySelectorAll<HTMLElement>('[data-edit][data-dirty="true"]').forEach((el) => commitElement(el))
  }, [commitElement])

  const getDocumentHtml = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return document
    const clone = doc.documentElement.cloneNode(true) as HTMLElement
    clone.querySelector('#rc-doc-edit-style')?.remove()
    clone.querySelectorAll('[contenteditable]').forEach((el) => el.removeAttribute('contenteditable'))
    clone.querySelectorAll('[spellcheck]').forEach((el) => el.removeAttribute('spellcheck'))
    clone.querySelectorAll('[data-dirty]').forEach((el) => el.removeAttribute('data-dirty'))
    clone.querySelectorAll('[data-edit]').forEach((el) => {
      el.removeAttribute('data-edit')
      el.removeAttribute('data-edit-multiline')
      el.removeAttribute('data-edit-type')
    })
    return `<!doctype html>${clone.outerHTML}`
  }, [document])

  useImperativeHandle(ref, () => ({ commitAll, getDocumentHtml }), [commitAll, getDocumentHtml])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const width = el.clientWidth
      if (width > 0) setScale(Math.min(1, Math.max(0.3, width / A4_WIDTH_PX)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const handleLoad = useCallback(() => {
    const doc = iframeRef.current?.contentDocument
    if (!doc) return

    // Links must stay clickable for editing, not navigate the iframe away.
    doc.addEventListener('click', (event) => {
      const anchor = (event.target as Element | null)?.closest?.('a')
      if (anchor) event.preventDefault()
    })

    const style = doc.createElement('style')
    style.id = 'rc-doc-edit-style'
    style.textContent = EDIT_STYLE
    doc.head.appendChild(style)

    doc.querySelectorAll<HTMLElement>('[data-edit]').forEach((el) => {
      el.setAttribute('contenteditable', 'plaintext-only')
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true')
      el.setAttribute('spellcheck', 'true')
      el.addEventListener('input', () => {
        el.dataset.dirty = 'true'
        scheduleMeasure()
      })
      el.addEventListener('blur', () => {
        commitElement(el)
        scheduleMeasure()
      })
      el.addEventListener('keydown', (event) => {
        const multiline = el.dataset.editMultiline === 'true'
        if (event.key === 'Escape') {
          event.preventDefault()
          el.blur()
        } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
          event.preventDefault()
          el.blur()
        }
      })
    })

    measure()
    doc.fonts?.ready.then(() => measure()).catch(() => {})
  }, [commitElement, measure, scheduleMeasure])

  return (
    <div ref={containerRef} className={cn('flex w-full justify-center', className)}>
      <div className="relative shrink-0" style={{ width: A4_WIDTH_PX * scale, height: contentHeight * scale }}>
        <div
          className="absolute left-0 top-0 origin-top-left overflow-hidden bg-white shadow-page ring-1 ring-black/5"
          style={{ width: A4_WIDTH_PX, height: contentHeight, transform: `scale(${scale})` }}
        >
          <iframe
            ref={iframeRef}
            title="Editable document"
            srcDoc={document}
            onLoad={handleLoad}
            sandbox="allow-same-origin"
            className="block border-0 bg-white"
            style={{ width: A4_WIDTH_PX, height: contentHeight }}
          />
        </div>
      </div>
    </div>
  )
})
