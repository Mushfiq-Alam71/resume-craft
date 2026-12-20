import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Formats `2021-04` as `Apr 2021`. Falls back to the raw string. */
export function formatMonth(value: string): string {
  if (!value) return ''
  const match = /^(\d{4})-(\d{1,2})$/.exec(value.trim())
  if (!match) return value.trim()
  const month = Number(match[2])
  if (month < 1 || month > 12) return match[1]
  return `${MONTHS[month - 1]} ${match[1]}`
}

/** Turns loose text ("Jan 2020", "2020-01", "01/2020", "2020") into `YYYY-MM` when possible. */
export function normalizeMonth(value: string): string {
  const raw = value.trim()
  if (!raw) return ''
  if (/^\d{4}-\d{1,2}$/.test(raw)) {
    const [year, month] = raw.split('-')
    return `${year}-${month.padStart(2, '0')}`
  }
  const monthNames = MONTHS.map((m) => m.toLowerCase())
  const monthMatch = raw.match(/([a-z]{3,})/i)
  const yearMatch = raw.match(/(19|20)\d{2}/)
  if (yearMatch) {
    if (monthMatch) {
      const idx = monthNames.findIndex((m) => monthMatch[1].toLowerCase().startsWith(m))
      if (idx >= 0) return `${yearMatch[0]}-${String(idx + 1).padStart(2, '0')}`
    }
    return yearMatch[0]
  }
  return raw
}

export function dateRange(start: string, end: string, current = false): string {
  const from = formatMonth(start)
  const to = current ? 'Present' : formatMonth(end)
  if (from && to) return `${from} – ${to}`
  return from || to
}

export function monthSortKey(value: string): number {
  const match = /^(\d{4})(?:-(\d{1,2}))?/.exec(value.trim())
  if (!match) return 0
  return Number(match[1]) * 12 + Number(match[2] ?? 0)
}

/** Strips protocol + trailing slash for compact display of links. */
export function prettyUrl(value: string): string {
  return value.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

export function downloadFile(filename: string, contents: string, type = 'application/json') {
  const blob = new Blob([contents], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function fileSafeName(value: string, fallback = 'resume') {
  return slugify(value) || fallback
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Converts blank-line separated text into paragraphs, newlines into <br>. */
export function textToHtml(value: string): string {
  const escaped = escapeHtml(value.trim())
  if (!escaped) return ''
  return escaped
    .split(/\n{2,}/)
    .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
    .join('')
}

export function dedupe<T>(items: T[]): T[] {
  return Array.from(new Set(items))
}

export function pluralize(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

export function formatRelative(timestamp: number): string {
  const diff = Date.now() - timestamp
  if (diff < 5000) return 'just now'
  if (diff < 60_000) return `${Math.floor(diff / 1000)}s ago`
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
