import { classicTemplate } from './classic'
import { cobaltTemplate } from './cobalt'
import { compactTemplate } from './compact'
import { limeTemplate } from './lime'
import { meridianTemplate } from './meridian'
import { modernTemplate } from './modern'
import type { ResumeTemplate } from './types'

export const builtInTemplates: ResumeTemplate[] = [
  classicTemplate,
  modernTemplate,
  compactTemplate,
  cobaltTemplate,
  meridianTemplate,
  limeTemplate,
]

export function findTemplate(templates: ResumeTemplate[], id: string | undefined): ResumeTemplate {
  return templates.find((t) => t.id === id) ?? classicTemplate
}

export type { ResumeTemplate } from './types'
