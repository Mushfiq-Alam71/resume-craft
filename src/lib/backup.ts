import { parseResume, type Resume } from './schema'
import { useTemplateStore } from './template-store'
import type { ResumeTemplate } from '@/templates/types'

export type BackupFile = {
  app: 'resumecraft'
  version: 1
  exportedAt: string
  resume: Resume
  templates?: ResumeTemplate[]
}

export function buildBackup(resume: Resume): BackupFile {
  return {
    app: 'resumecraft',
    version: 1,
    exportedAt: new Date().toISOString(),
    resume,
    templates: useTemplateStore.getState().custom,
  }
}

export type ImportedBackup = {
  resume: Resume
  templates: ResumeTemplate[]
}

export function readBackup(raw: string): ImportedBackup {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('That file is not valid JSON.')
  }

  const candidate = parsed as Partial<BackupFile> & Record<string, unknown>
  const resumeSource = candidate.resume ?? (candidate.basics ? candidate : null)
  if (!resumeSource) throw new Error('No resume found in that file.')
  const resume = parseResume(resumeSource)

  const templates = Array.isArray(candidate.templates)
    ? candidate.templates.filter(
        (template): template is ResumeTemplate =>
          Boolean(template && typeof template === 'object' && 'html' in template && 'css' in template),
      )
    : []

  return { resume, templates }
}
