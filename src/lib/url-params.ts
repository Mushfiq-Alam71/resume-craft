import { readBackup, type ImportedBackup } from './backup'

/**
 * URL handoff for automation.
 *
 *   /editor?import=<base64url JSON>   load a resume (or a full backup)
 *   /editor?data=<JSON>               same, raw JSON instead of base64url
 *   /editor?template=classic          apply a built-in template id
 *   /editor?export=pdf                download the PDF once the preview settles
 *
 * The import value may be a bare resume object, `{ resume }`, or a complete
 * backup wrapper. Parsing reuses the same tolerant reader as Settings →
 * Restore backup, so a URL import is validated exactly like a file import.
 */

export type EditorUrlParams = {
  /** Raw value of `?import=` or `?data=` ('' when absent). */
  importValue: string
  /** True when the URL asks for an automatic PDF download. */
  exportPdf: boolean
  /** Requested template id from `?template=` ('' when absent). */
  templateId: string
}

const EXPORT_FLAGS = new Set(['pdf', 'download', '1', 'true', 'yes'])

function exportRequested(params: URLSearchParams): boolean {
  const value = params.get('export') ?? params.get('download')
  if (value === null) return false
  const flag = value.trim().toLowerCase()
  // `?export` with no value is a bare flag; `?export=false` explicitly opts out.
  if (!flag) return true
  return EXPORT_FLAGS.has(flag)
}

export function readEditorParams(search: string): EditorUrlParams {
  const params = new URLSearchParams(search)
  return {
    importValue: (params.get('import') ?? params.get('data') ?? '').trim(),
    exportPdf: exportRequested(params),
    templateId: (params.get('template') ?? '').trim(),
  }
}

function looksLikeJson(value: string): boolean {
  return value.startsWith('{') || value.startsWith('[')
}

function decodeBase64Url(value: string): string {
  const normalized = value
    .replace(/\s+/g, '')
    // A `+` in a query string is decoded to a space by URLSearchParams.
    .replace(/ /g, '+')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)

  let binary: string
  try {
    binary = atob(padded)
  } catch {
    throw new Error('The import value is neither JSON nor valid base64url.')
  }
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

/** Decodes an `?import=` / `?data=` value into a validated resume + templates. */
export function parseImportValue(value: string): ImportedBackup {
  const raw = value.trim()
  if (!raw) throw new Error('The import parameter is empty.')

  let json = raw
  if (!looksLikeJson(json)) {
    // Tolerate a value that was percent-encoded twice.
    if (json.startsWith('%')) {
      try {
        json = decodeURIComponent(json)
      } catch {
        /* fall through to base64 */
      }
    }
    if (!looksLikeJson(json)) json = decodeBase64Url(json)
  }

  return readBackup(json)
}

/** Removes `import` / `data` / `template` after applying them, keeping `export`. */
export function clearImportParams(): void {
  try {
    const url = new URL(window.location.href)
    const keys = ['import', 'data', 'template']
    if (!keys.some((key) => url.searchParams.has(key))) return
    for (const key of keys) url.searchParams.delete(key)
    window.history.replaceState(window.history.state, '', url)
  } catch {
    /* history is best-effort */
  }
}
