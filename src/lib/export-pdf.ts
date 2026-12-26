/**
 * Downloads an exact-A4 PDF of the rendered resume.
 *
 * The browser print dialog can't be told which paper size to use — on an en-US
 * machine it defaults to US Letter and centres the A4 sheet, leaving white bars
 * down both sides — and it blocks automation. So the already-laid-out document
 * is printed by the server's headless browser (local Chrome/Edge, or the
 * bundled Chromium on a serverless host) with a fixed `@page { size: 210mm
 * 297mm }`.
 *
 * The result is always a real downloaded file. There is deliberately no
 * "fall back to the print dialog" path: callers surface the error instead.
 */

export type PdfExportResult =
  | { ok: true }
  | { ok: false; error: string }

export type PdfExportState = 'idle' | 'working' | 'downloaded' | 'error'

async function readErrorMessage(response: Response): Promise<string> {
  // A static host answers `POST /api/pdf` with the app shell (often 405 Method
  // Not Allowed) when a catch-all SPA rewrite shadows the function. Say so
  // instead of leaving the user with a bare status code.
  const contentType = (response.headers.get('content-type') ?? '').toLowerCase()
  if (contentType.includes('text/html')) {
    return `The PDF service is not reachable at /api/pdf: the server returned a web page instead of a PDF. The API route is being intercepted — on Vercel, keep the SPA rewrite as /((?!api/).*) and redeploy. (${response.status})`
  }
  try {
    const data = (await response.json()) as { error?: unknown }
    if (typeof data?.error === 'string' && data.error.trim()) return data.error
  } catch {
    /* not JSON */
  }
  return `The PDF renderer returned ${response.status} ${response.statusText}`.trim() + '.'
}

export async function exportPdf(html: string, filename: string): Promise<PdfExportResult> {
  let response: Response
  try {
    response = await fetch('/api/pdf', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, filename, baseHref: window.location.origin }),
    })
  } catch {
    return { ok: false, error: 'Could not reach the PDF renderer. Check your connection and try again.' }
  }

  if (!response.ok) return { ok: false, error: await readErrorMessage(response) }

  const blob = await response.blob()
  if (!blob.size) return { ok: false, error: 'The PDF renderer returned an empty file.' }
  if (blob.type && !blob.type.toLowerCase().includes('pdf')) {
    return { ok: false, error: 'The PDF renderer returned an unexpected response.' }
  }

  const name = `${filename.replace(/\.pdf$/i, '') || 'resume'}.pdf`
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return { ok: true }
}
