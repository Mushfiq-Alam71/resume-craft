import type { Resume } from './schema'
import { normalizeMonth } from './utils'

export type DocumentEditKind = 'single' | 'multiline' | 'dates' | 'month'

function cleanText(raw: string, multiline: boolean) {
  const normalized = raw.replace(/\r\n?/g, '\n')
  return multiline ? normalized.replace(/\n{3,}/g, '\n\n').trim() : normalized.replace(/\s+/g, ' ').trim()
}

function at<T>(list: T[], rawIndex: string): T | null {
  const index = Number(rawIndex)
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return null
  return list[index]
}

function setListItem(list: string[], rawIndex: string, value: string) {
  const index = Number(rawIndex)
  if (!Number.isInteger(index) || index < 0 || index >= list.length) return
  list[index] = value
}

function editDateRange(target: { start: string; end: string; current?: boolean }, raw: string, allowCurrent: boolean) {
  const text = raw.replace(/\s+/g, ' ').trim()
  if (!text) {
    target.start = ''
    target.end = ''
    if (allowCurrent) target.current = false
    return
  }

  let parts = text
    .split(/\s*(?:[–—]|\s-\s|\s+to\s+)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean)

  if (parts.length === 1) {
    const hyphen = /^((?:19|20)\d{2})\s*[-/]\s*((?:19|20)\d{2})$/.exec(text)
    if (hyphen) parts = [hyphen[1], hyphen[2]]
  }

  if (parts.length === 1) {
    target.start = normalizeMonth(parts[0])
    target.end = ''
    if (allowCurrent) target.current = false
    return
  }

  target.start = normalizeMonth(parts[0])
  const right = parts[1]
  if (/^(present|current|now)$/i.test(right)) {
    target.end = ''
    if (allowCurrent) target.current = true
  } else {
    target.end = normalizeMonth(right)
    if (allowCurrent) target.current = false
  }
}

/**
 * Applies an inline document edit (from `data-edit` paths in the rendered
 * template) back onto the structured resume, so the editor and PDF export stay
 * in sync with what the user typed on the page.
 */
export function applyDocumentEdit(
  draft: Resume,
  path: string,
  rawValue: string,
  kind: DocumentEditKind = 'single',
): void {
  const parts = path.split('.')
  const [root, first, ...rest] = parts
  const value = cleanText(rawValue, kind === 'multiline')

  if (root === 'summary' && parts.length === 1) {
    draft.summary = value
    return
  }

  if (root === 'basics' && rest.length === 0) {
    switch (first) {
      case 'fullName':
      case 'headline':
      case 'email':
      case 'phone':
      case 'location':
      case 'website':
      case 'linkedin':
      case 'github':
        draft.basics[first] = value
        break
    }
    return
  }

  switch (root) {
    case 'experience': {
      const item = at(draft.experience, first)
      if (!item) return
      if (rest.length === 1) {
        switch (rest[0]) {
          case 'role':
          case 'company':
          case 'location':
          case 'summary':
            item[rest[0]] = value
            break
          case 'dates':
            editDateRange(item, value, true)
            break
        }
      } else if (rest.length === 2 && rest[0] === 'bullets') {
        setListItem(item.bullets, rest[1], value)
      }
      return
    }

    case 'education': {
      const item = at(draft.education, first)
      if (!item) return
      if (rest.length === 1) {
        switch (rest[0]) {
          case 'degree':
            item.degree = value
            // The rendered degree line combines degree + field; once edited as
            // one line, keep it as the degree so nothing is duplicated.
            item.field = ''
            break
          case 'school':
          case 'location':
          case 'details':
            item[rest[0]] = value
            break
          case 'dates':
            editDateRange(item, value, false)
            break
        }
      }
      return
    }

    case 'skills': {
      const item = at(draft.skills, first)
      if (!item) return
      if (rest.length === 1 && rest[0] === 'group') item.group = value
      else if (rest.length === 2 && rest[0] === 'items') setListItem(item.items, rest[1], value)
      return
    }

    case 'projects': {
      const item = at(draft.projects, first)
      if (!item) return
      if (rest.length === 1) {
        if (rest[0] === 'name' || rest[0] === 'url') item[rest[0]] = value
      } else if (rest.length === 2) {
        if (rest[0] === 'tech') setListItem(item.tech, rest[1], value)
        else if (rest[0] === 'bullets') setListItem(item.bullets, rest[1], value)
      }
      return
    }

    case 'certifications': {
      const item = at(draft.certifications, first)
      if (!item) return
      if (rest.length === 1) {
        if (rest[0] === 'name' || rest[0] === 'issuer') item[rest[0]] = value
        else if (rest[0] === 'date') item.date = normalizeMonth(value)
      }
      return
    }

    case 'languages': {
      const item = at(draft.languages, first)
      if (!item) return
      if (rest.length === 1 && (rest[0] === 'name' || rest[0] === 'level')) item[rest[0]] = value
      return
    }

    case 'custom': {
      const item = at(draft.custom, first)
      if (!item) return
      if (rest.length === 1) {
        if (rest[0] === 'title' || rest[0] === 'text') item[rest[0]] = value
      } else if (rest.length === 2 && rest[0] === 'items') {
        setListItem(item.items, rest[1], value)
      }
      return
    }
  }
}
