import * as pdfjs from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

export type ExtractedFile = {
  text: string
  kind: 'pdf' | 'docx' | 'text'
  pages: number
  fileName: string
  bytes: number
}

export class ExtractionError extends Error {}

/** Pulls the text layer out of a PDF, DOCX or plain text file. Runs fully in the browser. */
export async function extractTextFromFile(file: File): Promise<ExtractedFile> {
  const name = file.name.toLowerCase()
  const bytes = file.size

  try {
    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      const data = await file.arrayBuffer()
      const pdf = await pdfjs.getDocument({ data }).promise
      const pages: string[] = []
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber)
        const content = await page.getTextContent()
        let line = ''
        const lines: string[] = []
        for (const item of content.items) {
          if (!('str' in item)) continue
          line += item.str
          if ('hasEOL' in item && item.hasEOL) {
            lines.push(line.trim())
            line = ''
          } else {
            line += ' '
          }
        }
        if (line.trim()) lines.push(line.trim())
        pages.push(lines.join('\n'))
      }
      const text = cleanText(pages.join('\n\n'))
      if (text.replace(/\s/g, '').length < 60) {
        throw new ExtractionError(
          'This PDF has no selectable text — it looks like a scan or an export from a design tool. Paste the text instead.',
        )
      }
      return { text, kind: 'pdf', pages: pdf.numPages, fileName: file.name, bytes }
    }

    if (name.endsWith('.docx') || file.type.includes('wordprocessingml')) {
      const arrayBuffer = await file.arrayBuffer()
      const result = await mammoth.extractRawText({ arrayBuffer })
      const text = cleanText(result.value)
      if (text.replace(/\s/g, '').length < 60) {
        throw new ExtractionError('That DOCX file appears to be empty.')
      }
      return { text, kind: 'docx', pages: Math.max(1, Math.ceil(text.length / 3000)), fileName: file.name, bytes }
    }

    if (name.endsWith('.doc')) {
      throw new ExtractionError('Legacy .doc files are not supported. Save as .docx or PDF, or paste the text.')
    }

    if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
      const text = cleanText(await file.text())
      if (!text.trim()) throw new ExtractionError('That file is empty.')
      return { text, kind: 'text', pages: Math.max(1, Math.ceil(text.length / 3000)), fileName: file.name, bytes }
    }

    throw new ExtractionError('Unsupported file. Use PDF, DOCX, TXT or paste the text.')
  } catch (error) {
    if (error instanceof ExtractionError) throw error
    throw new ExtractionError(
      `Could not read that file. ${error instanceof Error ? error.message : ''}`.trim(),
    )
  }
}

function cleanText(value: string) {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function isPdfFile(file: File) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export type RenderedPdfPage = {
  /** PNG data URL, ready for an <img> or a vision request. */
  dataUrl: string
  width: number
  height: number
}

export type RenderedPdf = {
  /** The rasterised pages, in reading order. */
  pages: RenderedPdfPage[]
  /** Total page count of the document — may be larger than `pages.length`. */
  totalPages: number
}

export type RenderPdfOptions = {
  /** How many pages to render from the start. Defaults to 3. */
  maxPages?: number
  /** Approximate pixel width of each rendered page. Defaults to 1100. */
  targetWidth?: number
}

/**
 * Rasterises the first pages of a PDF to PNG images so a vision model can read
 * the layout. Runs fully in the browser — the file never leaves the machine.
 */
export async function renderPdfToImages(file: File, options: RenderPdfOptions = {}): Promise<RenderedPdf> {
  const { maxPages = 3, targetWidth = 1100 } = options
  try {
    const data = await file.arrayBuffer()
    const loadingTask = pdfjs.getDocument({ data })
    const pdf = await loadingTask.promise
    try {
      const count = Math.min(pdf.numPages, Math.max(1, maxPages))
      const pages: RenderedPdfPage[] = []
      for (let pageNumber = 1; pageNumber <= count; pageNumber++) {
        const page = await pdf.getPage(pageNumber)
        const base = page.getViewport({ scale: 1 })
        const scale = Math.min(3, Math.max(0.5, targetWidth / base.width))
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const context = canvas.getContext('2d')
        if (!context) throw new ExtractionError('This browser cannot rasterise PDF pages.')
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        await page.render({ canvas, canvasContext: context, viewport }).promise
        pages.push({ dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height })
        page.cleanup()
      }
      if (!pages.length) throw new ExtractionError('That PDF has no pages to read.')
      return { pages, totalPages: pdf.numPages }
    } finally {
      await loadingTask.destroy()
    }
  } catch (error) {
    if (error instanceof ExtractionError) throw error
    throw new ExtractionError(
      `Could not read that PDF. ${error instanceof Error ? error.message : ''}`.trim(),
    )
  }
}

/** Reads a File as base64 (no data: prefix) for vision requests. */
export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}
