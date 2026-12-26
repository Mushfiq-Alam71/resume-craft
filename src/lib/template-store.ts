import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { builtInTemplates } from '@/templates'
import type { ResumeTemplate } from '@/templates/types'
import type { SectionId, Theme } from './schema'
import { uid } from './utils'

type CustomTemplate = ResumeTemplate & { builtIn: false }

export type NewTemplateInput = {
  name: string
  blurb?: string
  html: string
  css: string
  hasSidebar?: boolean
  supportsPhoto?: boolean
  shortSocialLinks?: boolean
  defaults?: Partial<Theme>
  sectionLabels?: Partial<Record<SectionId, string>>
  sidebarDefaults?: SectionId[]
}

type TemplateStore = {
  custom: CustomTemplate[]
  add: (input: NewTemplateInput) => CustomTemplate
  update: (id: string, patch: Partial<Pick<CustomTemplate, 'name' | 'blurb' | 'html' | 'css' | 'hasSidebar'>>) => void
  remove: (id: string) => void
}

export const useTemplateStore = create<TemplateStore>()(
  persist(
    (set) => ({
      custom: [],
      add: ({
        name,
        blurb,
        html,
        css,
        hasSidebar,
        supportsPhoto,
        shortSocialLinks,
        defaults,
        sectionLabels,
        sidebarDefaults,
      }) => {
        const template: CustomTemplate = {
          id: `custom_${uid('tpl')}`,
          name: name || 'Custom template',
          blurb: blurb || 'Generated from a design',
          builtIn: false,
          hasSidebar: hasSidebar ?? /\{\{\s*sidebar\s*\}\}/.test(html),
          supportsPhoto,
          shortSocialLinks,
          html,
          css,
          defaults,
          sectionLabels,
          sidebarDefaults,
          createdAt: Date.now(),
        }
        set((state) => ({ custom: [...state.custom, template] }))
        return template
      },
      update: (id, patch) =>
        set((state) => ({
          custom: state.custom.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),
      remove: (id) => set((state) => ({ custom: state.custom.filter((t) => t.id !== id) })),
    }),
    { name: 'rc-templates-v1', version: 1 },
  ),
)

/** All templates, built-ins first. Safe to call outside React. */
export function allTemplates(): ResumeTemplate[] {
  return [...builtInTemplates, ...useTemplateStore.getState().custom]
}

export function templateById(id: string | undefined): ResumeTemplate {
  return allTemplates().find((t) => t.id === id) ?? builtInTemplates[0]
}
