import type { SectionId, Theme } from '@/lib/schema'

export type ResumeTemplate = {
  id: string
  name: string
  blurb: string
  builtIn: boolean
  /** Whether the skeleton exposes a {{sidebar}} slot. */
  hasSidebar: boolean
  /** Whether the template has a place for the uploaded portrait in its header. */
  supportsPhoto?: boolean
  /** Show LinkedIn/GitHub contacts as labelled links ("LinkedIn", "GitHub") instead of the raw URL. */
  shortSocialLinks?: boolean
  /** Page skeleton. Supported placeholders: {{header}}, {{summary}}, {{sidebar}}, {{main}}, {{footer}}. */
  html: string
  /** CSS scoped to the resume document. */
  css: string
  /** Applied when the template is selected. */
  defaults?: Partial<Theme>
  /** Display names for built-in sections (e.g. Summary → Profile). */
  sectionLabels?: Partial<Record<SectionId, string>>
  /** Sections pinned to {{sidebar}} when this template is applied. */
  sidebarDefaults?: SectionId[]
  createdAt?: number
}

export const TEMPLATE_PLACEHOLDERS = ['header', 'summary', 'sidebar', 'main', 'footer'] as const
