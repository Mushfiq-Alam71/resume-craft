import type { Resume } from './schema'
import { parseResume } from './schema'
import { dedupe, uid } from './utils'

/** Appends new items, skipping ones that look like the same role/school/skill. */
export function mergeResume(base: Resume, incoming: Resume): Resume {
  const merged = structuredClone(base)

  merged.basics = {
    fullName: base.basics.fullName || incoming.basics.fullName,
    headline: base.basics.headline || incoming.basics.headline,
    photo: base.basics.photo || incoming.basics.photo,
    photoVisible: base.basics.photo ? base.basics.photoVisible : incoming.basics.photoVisible,
    email: base.basics.email || incoming.basics.email,
    phone: base.basics.phone || incoming.basics.phone,
    location: base.basics.location || incoming.basics.location,
    website: base.basics.website || incoming.basics.website,
    linkedin: base.basics.linkedin || incoming.basics.linkedin,
    github: base.basics.github || incoming.basics.github,
  }
  merged.summary = base.summary || incoming.summary

  const experienceKeys = new Set(
    base.experience.map((entry) => `${entry.company}::${entry.role}`.toLowerCase()),
  )
  for (const entry of incoming.experience) {
    const key = `${entry.company}::${entry.role}`.toLowerCase()
    if (!experienceKeys.has(key)) {
      merged.experience.push({ ...entry, id: uid('exp') })
      experienceKeys.add(key)
    }
  }

  const educationKeys = new Set(base.education.map((entry) => `${entry.school}::${entry.degree}`.toLowerCase()))
  for (const entry of incoming.education) {
    const key = `${entry.school}::${entry.degree}`.toLowerCase()
    if (!educationKeys.has(key)) {
      merged.education.push({ ...entry, id: uid('edu') })
      educationKeys.add(key)
    }
  }

  const skillMap = new Map(merged.skills.map((group) => [group.group.toLowerCase(), group]))
  for (const group of incoming.skills) {
    const existing = skillMap.get(group.group.toLowerCase())
    if (existing) {
      existing.items = dedupe([...existing.items, ...group.items])
    } else {
      const copy = { ...group, id: uid('skl') }
      merged.skills.push(copy)
      skillMap.set(group.group.toLowerCase(), copy)
    }
  }

  const projectKeys = new Set(base.projects.map((entry) => entry.name.toLowerCase()))
  for (const entry of incoming.projects) {
    if (!projectKeys.has(entry.name.toLowerCase())) {
      merged.projects.push({ ...entry, id: uid('prj') })
      projectKeys.add(entry.name.toLowerCase())
    }
  }

  const certKeys = new Set(base.certifications.map((entry) => entry.name.toLowerCase()))
  for (const entry of incoming.certifications) {
    if (!certKeys.has(entry.name.toLowerCase())) {
      merged.certifications.push({ ...entry, id: uid('crt') })
      certKeys.add(entry.name.toLowerCase())
    }
  }

  const languageKeys = new Set(base.languages.map((entry) => entry.name.toLowerCase()))
  for (const entry of incoming.languages) {
    if (!languageKeys.has(entry.name.toLowerCase())) {
      merged.languages.push({ ...entry, id: uid('lng') })
      languageKeys.add(entry.name.toLowerCase())
    }
  }

  const customKeys = new Set(base.custom.map((entry) => entry.title.toLowerCase()))
  for (const entry of incoming.custom) {
    if (!customKeys.has(entry.title.toLowerCase())) {
      merged.custom.push({ ...entry, id: uid('cus') })
      customKeys.add(entry.title.toLowerCase())
    }
  }

  return merged
}

/** Keeps the current template/style but swaps the content for a parsed import. */
export function adoptContent(base: Resume, incoming: Resume): Resume {
  const next = structuredClone(incoming)
  next.meta = { ...base.meta, updatedAt: new Date().toISOString() }
  return parseResume(next)
}
