/**
 * Exports the rendered resume as an exact-A4 PDF.
 *
 * The browser print dialog can't be told which paper size to use — on an en-US
 * machine it defaults to US Letter and centres the A4 sheet, leaving white bars
 * down both sides. So we render the already-laid-out document on the local
 * server with a headless Chrome/Edge and a fixed `@page { size: 210mm 297mm }`.
 *
 * Returns `false` when no local renderer is available (e.g. a serverless host);
 * callers should then fall back to the browser print dialog.
 */
export async function exportPdf(html: string, filename: string): Promise<boolean> {
  let response: Response
  try {
    response = await fetch('/api/pdf', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ html, filename, baseHref: window.location.origin }),
    })
  } catch {
    return false
  }
  if (!response.ok) return false

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${filename.replace(/\.pdf$/i, '') || 'resume'}.pdf`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return true
}
