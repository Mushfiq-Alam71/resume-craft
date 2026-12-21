/**
 * A4 geometry and the "fit to one page" algorithm.
 *
 * The same function runs in two places: inside the preview iframe (where it is
 * called directly) and inside the server-side headless browser (where it is
 * serialized into `page.evaluate`). Keep it self-contained: no imports, no
 * closures, and no references to module-level values.
 */

/** Width of an A4 sheet in CSS pixels at 96 dpi. */
export const A4_WIDTH_PX = 793.7
/** Height of an A4 sheet in CSS pixels at 96 dpi. */
export const A4_HEIGHT_PX = 1122.52
/** Never auto-shrink below this — beyond it the text is too small to read. */
export const MIN_AUTO_FIT = 0.6

/**
 * Applies "fit to one page" to a resume document. The page is zoomed down while
 * its width/min-height grow inversely (see BASE_CSS), so the sheet still fills
 * exactly one A4 page after scaling. Returns the chosen scale.
 */
export function fitDocumentToPage(doc: Document = document): { fit: number; natural: number } {
  const a4Height = 1122.52
  const minFit = 0.6
  const root = doc.documentElement
  const page = doc.querySelector<HTMLElement>('.page')

  root.removeAttribute('data-fit')
  root.style.removeProperty('--fit')
  if (!root.hasAttribute('data-autofit') || !page) {
    root.removeAttribute('data-measure')
    return { fit: 1, natural: 0 }
  }

  // data-measure releases the 297mm floor, so the page box hugs its content.
  // It stays set through the search: each candidate is measured as the scaled
  // content height (width grows inversely while body zoom shrinks the result).
  root.setAttribute('data-measure', '1')
  const natural = page.getBoundingClientRect().height
  if (natural <= a4Height + 0.5) {
    root.removeAttribute('data-measure')
    return { fit: 1, natural }
  }

  root.setAttribute('data-fit', '1')
  let lo = minFit
  let hi = 1
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2
    root.style.setProperty('--fit', String(mid))
    const height = page.getBoundingClientRect().height
    if (height <= a4Height - 0.5) lo = mid
    else hi = mid
  }
  const fit = Math.max(minFit, Math.floor(lo * 1000) / 1000)
  root.removeAttribute('data-measure')
  root.style.setProperty('--fit', String(fit))
  return { fit, natural }
}
