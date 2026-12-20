import { z } from 'zod'
import { uid } from './utils'

/* -------------------------------------------------------------------------- */
/*  Sections                                                                   */
/* -------------------------------------------------------------------------- */

export const SECTION_IDS = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'custom',
] as const

export type SectionId = (typeof SECTION_IDS)[number]

export const SECTION_LABELS: Record<SectionId, string> = {
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  custom: 'Custom',
}

/* -------------------------------------------------------------------------- */
/*  Field helpers – tolerant of anything an AI or a human hands us              */
/* -------------------------------------------------------------------------- */

const text = () =>
  z.preprocess((v) => (typeof v === 'string' ? v : v == null ? '' : String(v)), z.string().trim())

const month = () =>
  z.preprocess((v) => (typeof v === 'string' ? v : v == null ? '' : String(v)), z.string().trim())

const boolean = () => z.preprocess((v) => v === true || v === 'true' || v === 1, z.boolean())

const list = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]), z.array(schema))

const bulletList = () => list(text())

/* -------------------------------------------------------------------------- */
/*  Entities                                                                   */
/* -------------------------------------------------------------------------- */

export const BasicsSchema = z.object({
  fullName: text(),
  headline: text(),
  /** Portrait photo as an image data URL (validated by `isPhotoDataUrl`). '' = none. */
  photo: text(),
  /** Whether the photo shows up in the rendered resume header. */
  photoVisible: boolean().default(true),
  email: text(),
  phone: text(),
  location: text(),
  website: text(),
  linkedin: text(),
  github: text(),
})

export const ExperienceSchema = z.object({
  id: z.string().default(() => uid('exp')),
  role: text(),
  company: text(),
  location: text(),
  start: month(),
  end: month(),
  current: boolean().default(false),
  summary: text(),
  bullets: bulletList(),
})

export const EducationSchema = z.object({
  id: z.string().default(() => uid('edu')),
  school: text(),
  degree: text(),
  field: text(),
  location: text(),
  start: month(),
  end: month(),
  details: text(),
})

export const SkillGroupSchema = z.object({
  id: z.string().default(() => uid('skl')),
  group: text(),
  items: bulletList(),
})

export const ProjectSchema = z.object({
  id: z.string().default(() => uid('prj')),
  name: text(),
  url: text(),
  tech: bulletList(),
  bullets: bulletList(),
})

export const CertificationSchema = z.object({
  id: z.string().default(() => uid('crt')),
  name: text(),
  issuer: text(),
  date: month(),
  url: text(),
})

export const LanguageSchema = z.object({
  id: z.string().default(() => uid('lng')),
  name: text(),
  level: text(),
})

export const CustomSectionSchema = z.object({
  id: z.string().default(() => uid('cus')),
  title: text(),
  text: text(),
  items: bulletList(),
})

export const ThemeSchema = z.object({
  font: z.enum(['inter', 'poppins', 'montserrat', 'arimo', 'serif', 'mono']).default('inter'),
  fontSize: z.number().min(8.5).max(13).default(10.5),
  lineHeight: z.number().min(1.2).max(1.8).default(1.45),
  accent: z.string().default('#4f46e5'),
  margin: z.number().min(6).max(24).default(14),
  /** Shrink the whole page proportionally when content spills past one A4 sheet. */
  fitToOnePage: z.boolean().default(true),
})

export const MetaSchema = z.object({
  title: text().default('My Resume'),
  templateId: z.string().default('classic'),
  theme: ThemeSchema.default(() => ThemeSchema.parse({})),
  sectionOrder: list(z.string()).default(() => [...SECTION_IDS]),
  hiddenSections: list(z.string()).default(() => []),
  sidebarSections: list(z.string()).default(() => []),
  updatedAt: z.string().default(() => new Date().toISOString()),
})

export const ResumeSchema = z.object({
  basics: BasicsSchema.default(() => BasicsSchema.parse({})),
  summary: text(),
  experience: list(ExperienceSchema).default(() => []),
  education: list(EducationSchema).default(() => []),
  skills: list(SkillGroupSchema).default(() => []),
  projects: list(ProjectSchema).default(() => []),
  certifications: list(CertificationSchema).default(() => []),
  languages: list(LanguageSchema).default(() => []),
  custom: list(CustomSectionSchema).default(() => []),
  meta: MetaSchema.default(() => MetaSchema.parse({})),
})

export type Basics = z.infer<typeof BasicsSchema>
export type Experience = z.infer<typeof ExperienceSchema>
export type Education = z.infer<typeof EducationSchema>
export type SkillGroup = z.infer<typeof SkillGroupSchema>
export type Project = z.infer<typeof ProjectSchema>
export type Certification = z.infer<typeof CertificationSchema>
export type Language = z.infer<typeof LanguageSchema>
export type CustomSection = z.infer<typeof CustomSectionSchema>
export type Theme = z.infer<typeof ThemeSchema>
export type Meta = z.infer<typeof MetaSchema>
export type Resume = z.infer<typeof ResumeSchema>

export type ListKey = 'experience' | 'education' | 'skills' | 'projects' | 'certifications' | 'languages' | 'custom'
export type ListItemMap = {
  experience: Experience
  education: Education
  skills: SkillGroup
  projects: Project
  certifications: Certification
  languages: Language
  custom: CustomSection
}

/* -------------------------------------------------------------------------- */
/*  Factories                                                                  */
/* -------------------------------------------------------------------------- */

export function emptyExperience(): Experience {
  return ExperienceSchema.parse({ id: uid('exp'), bullets: [''] })
}

export function emptyEducation(): Education {
  return EducationSchema.parse({ id: uid('edu') })
}

export function emptySkillGroup(): SkillGroup {
  return SkillGroupSchema.parse({ id: uid('skl'), items: [] })
}

export function emptyProject(): Project {
  return ProjectSchema.parse({ id: uid('prj'), bullets: [''] })
}

export function emptyCertification(): Certification {
  return CertificationSchema.parse({ id: uid('crt') })
}

export function emptyLanguage(): Language {
  return LanguageSchema.parse({ id: uid('lng') })
}

export function emptyCustomSection(): CustomSection {
  return CustomSectionSchema.parse({ id: uid('cus'), items: [''] })
}

/** Boots a Resume from loose JSON, filling in every missing field. */
export function parseResume(input: unknown): Resume {
  const result = ResumeSchema.safeParse(input)
  if (result.success) return result.data
  const fallback = ResumeSchema.parse({})
  if (input && typeof input === 'object') {
    const partial = ResumeSchema.partial().safeParse(input)
    if (partial.success) return { ...fallback, ...(partial.data as Partial<Resume>) } as Resume
  }
  return fallback
}

/** The resume shape we hand to the AI when asking it to extract an existing CV. */
export const AI_RESUME_CONTRACT = `{
  "basics": { "fullName": string, "headline": string, "email": string, "phone": string, "location": string, "website": string, "linkedin": string, "github": string },
  "summary": string,
  "experience": [{ "role": string, "company": string, "location": string, "start": "YYYY-MM", "end": "YYYY-MM", "current": boolean, "summary": string, "bullets": string[] }],
  "education": [{ "school": string, "degree": string, "field": string, "location": string, "start": "YYYY-MM", "end": "YYYY-MM", "details": string }],
  "skills": [{ "group": string, "items": string[] }],
  "projects": [{ "name": string, "url": string, "tech": string[], "bullets": string[] }],
  "certifications": [{ "name": string, "issuer": string, "date": "YYYY-MM", "url": string }],
  "languages": [{ "name": string, "level": string }],
  "custom": [{ "title": string, "text": string, "items": string[] }]
}`
