import type { Resume } from './schema'
import type { ResumeTemplate } from '@/templates/types'

/** Applies a template's identity, default styling and a sensible sidebar split. */
export function applyTemplate(resume: Resume, template: ResumeTemplate) {
  resume.meta.templateId = template.id
  if (template.defaults) Object.assign(resume.meta.theme, template.defaults)
  if (!template.hasSidebar) {
    resume.meta.sidebarSections = []
  } else if (template.sidebarDefaults) {
    // Templates with a strong column layout bring their own section split.
    resume.meta.sidebarSections = [...template.sidebarDefaults]
  } else if (resume.meta.sidebarSections.length === 0) {
    // A fresh two-column layout looks broken with an empty sidebar, so start
    // with the sections people usually want there.
    resume.meta.sidebarSections = ['skills', 'certifications', 'languages']
  }
}
