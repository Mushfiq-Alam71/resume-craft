import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Plus, UserRound } from 'lucide-react'
import { builtInTemplates, findTemplate } from '@/templates'
import { useTemplateStore } from '@/lib/template-store'
import { useResume, useResumeStore } from '@/lib/store'
import {
  emptyCertification,
  emptyCustomSection,
  emptyEducation,
  emptyExperience,
  emptyLanguage,
  emptyProject,
  emptySkillGroup,
  type Basics,
  type Resume,
} from '@/lib/schema'
import { readPhotoFile } from '@/lib/photo'
import { toast } from '@/lib/toast-store'
import { cn, uid } from '@/lib/utils'
import { AutoTextarea, Button, Input, Switch } from '@/components/ui/primitives'
import { BulletList, MonthInput, TagInput } from './inputs'
import { EntryCard } from './EntryCard'

/* -------------------------------------------------------------------------- */
/*  Shared bits                                                                */
/* -------------------------------------------------------------------------- */

function MiniField({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('block min-w-0', className)}>
      <span className="mb-1 block text-[10.5px] font-[600] uppercase tracking-[0.07em] text-muted">{label}</span>
      {children}
    </label>
  )
}

function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong/70 bg-transparent py-2.5 text-[13px] font-[550] text-muted transition hover:border-accent/50 hover:bg-accent-soft/40 hover:text-accent"
    >
      <Plus className="size-4" />
      {children}
    </button>
  )
}

function useUndoableChange() {
  return (apply: (draft: Resume) => void, message: string) => {
    const before = structuredClone(useResumeStore.getState().resume)
    useResumeStore.getState().update(apply)
    toast.withAction('success', message, {
      label: 'Undo',
      onClick: () => useResumeStore.getState().replace(before),
    })
  }
}

function move<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const next = [...list]
  const target = index + direction
  if (target < 0 || target >= next.length) return list
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

/* -------------------------------------------------------------------------- */
/*  Basics                                                                     */
/* -------------------------------------------------------------------------- */

function PhotoField() {
  const resume = useResume()
  const basics = resume.basics
  const customTemplates = useTemplateStore((state) => state.custom)
  const template = useMemo(
    () => findTemplate([...builtInTemplates, ...customTemplates], resume.meta.templateId),
    [customTemplates, resume.meta.templateId],
  )
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const dataUrl = await readPhotoFile(file)
      update((draft) => {
        draft.basics.photo = dataUrl
        draft.basics.photoVisible = true
      })
      toast.success('Photo added', 'It now appears in the resume header.')
    } catch (error) {
      toast.error('Could not add photo', error instanceof Error ? error.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  // Only templates with a photo slot offer the upload option.
  if (!template.supportsPhoto) return null

  return (
    <div className="sm:col-span-2">
      <span className="mb-1 block text-[10.5px] font-[600] uppercase tracking-[0.07em] text-muted">Photo</span>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-line-strong/70 px-3 py-2.5">
        {basics.photo ? (
          <img
            src={basics.photo}
            alt="Your resume photo"
            className="size-12 shrink-0 rounded-full object-cover ring-1 ring-line"
          />
        ) : (
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-bg text-muted">
            <UserRound className="size-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-[550] text-ink">{basics.photo ? 'Photo added' : 'No photo yet'}</p>
          <p className="text-[11.5px] text-muted">Optional — PNG, JPEG or WebP up to 10 MB, kept on this device.</p>
        </div>
        {basics.photo ? (
          <label className="flex items-center gap-2 text-[12px] font-[550] text-muted">
            <Switch
              size="sm"
              checked={basics.photoVisible}
              label="Show photo in resume"
              onChange={(checked) => update((draft) => void (draft.basics.photoVisible = checked))}
            />
            Show
          </label>
        ) : null}
        <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => inputRef.current?.click()}>
          {basics.photo ? 'Replace' : 'Upload photo'}
        </Button>
        {basics.photo ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => undoable((draft) => void (draft.basics.photo = ''), 'Photo removed')}
          >
            Remove
          </Button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={onFile}
      />
    </div>
  )
}

/** Only the plain-text basics keys — `photoVisible` is a boolean handled elsewhere. */
type TextBasicsKey = { [K in keyof Basics]: Basics[K] extends string ? K : never }[keyof Basics]

export function BasicsEditor() {
  const resume = useResume()
  const update = useResumeStore((state) => state.update)
  const basics = resume.basics

  const set = (key: TextBasicsKey) => (event: React.ChangeEvent<HTMLInputElement>) =>
    update((draft) => {
      draft.basics[key] = event.target.value
    })

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <MiniField label="Full name" className="sm:col-span-2">
        <Input value={basics.fullName} onChange={set('fullName')} placeholder="Alex Morgan" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="Headline" className="sm:col-span-2">
        <Input
          value={basics.headline}
          onChange={set('headline')}
          placeholder="Senior Frontend Engineer"
          className="h-9 text-[13px]"
        />
      </MiniField>
      <PhotoField />
      <MiniField label="Email">
        <Input value={basics.email} onChange={set('email')} placeholder="you@example.com" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="Phone">
        <Input value={basics.phone} onChange={set('phone')} placeholder="+1 (555) 000-0000" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="Location">
        <Input value={basics.location} onChange={set('location')} placeholder="City, Country" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="Website">
        <Input value={basics.website} onChange={set('website')} placeholder="yoursite.dev" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="LinkedIn">
        <Input value={basics.linkedin} onChange={set('linkedin')} placeholder="linkedin.com/in/you" className="h-9 text-[13px]" />
      </MiniField>
      <MiniField label="GitHub / Portfolio">
        <Input value={basics.github} onChange={set('github')} placeholder="github.com/you" className="h-9 text-[13px]" />
      </MiniField>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Summary                                                                    */
/* -------------------------------------------------------------------------- */

export function SummaryEditor() {
  const summary = useResume().summary
  const update = useResumeStore((state) => state.update)
  return (
    <div>
      <AutoTextarea
        value={summary}
        placeholder="Two or three sentences: what you do, your strongest proof point, and what you're looking for."
        className="min-h-24 text-[13.5px]"
        onChange={(event) => update((draft) => void (draft.summary = event.target.value))}
      />
      <div className="mt-1 flex items-center justify-between px-1 text-[11px] text-muted">
        <span>Blank line = new paragraph.</span>
        <span className={cn(summary.length > 550 && 'text-warning')}>{summary.length} chars</span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Experience                                                                 */
/* -------------------------------------------------------------------------- */

export function ExperienceEditor() {
  const experience = useResume().experience
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {experience.map((entry, index) => (
        <EntryCard
          key={entry.id}
          canMoveUp={index > 0}
          canMoveDown={index < experience.length - 1}
          onMoveUp={() => update((draft) => void (draft.experience = move(draft.experience, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.experience = move(draft.experience, index, 1)))}
          onRemove={() =>
            undoable((draft) => void draft.experience.splice(index, 1), 'Role removed')
          }
          removeLabel="Remove role"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={entry.role}
              placeholder="Job title"
              className="text-[14px] font-[600]"
              onChange={(event) => update((draft) => void (draft.experience[index].role = event.target.value))}
            />
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <MiniField label="Company">
              <Input
                value={entry.company}
                placeholder="Company"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.experience[index].company = event.target.value))}
              />
            </MiniField>
            <MiniField label="Location">
              <Input
                value={entry.location}
                placeholder="Remote / City"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.experience[index].location = event.target.value))}
              />
            </MiniField>
          </div>
          <div className="mt-2 flex items-end gap-2">
            <MiniField label="Start" className="w-[104px] shrink-0">
              <MonthInput
                value={entry.start}
                onChange={(value) => update((draft) => void (draft.experience[index].start = value))}
              />
            </MiniField>
            <MiniField label="End" className="w-[104px] shrink-0">
              <MonthInput
                value={entry.end}
                disabled={entry.current}
                placeholder={entry.current ? 'Present' : 'Jun 2024'}
                onChange={(value) => update((draft) => void (draft.experience[index].end = value))}
              />
            </MiniField>
            <label className="mb-1 flex h-9 items-center gap-2 text-[12px] font-[550] text-muted">
              <Switch
                size="sm"
                checked={entry.current}
                label="Current role"
                onChange={(checked) =>
                  update((draft) => {
                    draft.experience[index].current = checked
                    if (checked) draft.experience[index].end = ''
                  })
                }
              />
              Current
            </label>
          </div>
          <div className="mt-2.5">
            <BulletList
              items={entry.bullets}
              onChange={(items) => update((draft) => void (draft.experience[index].bullets = items))}
            />
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.experience.push(emptyExperience()))}>Add role</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Education                                                                  */
/* -------------------------------------------------------------------------- */

export function EducationEditor() {
  const education = useResume().education
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {education.map((entry, index) => (
        <EntryCard
          key={entry.id}
          canMoveUp={index > 0}
          canMoveDown={index < education.length - 1}
          onMoveUp={() => update((draft) => void (draft.education = move(draft.education, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.education = move(draft.education, index, 1)))}
          onRemove={() => undoable((draft) => void draft.education.splice(index, 1), 'Education removed')}
          removeLabel="Remove education"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={entry.school}
              placeholder="School or university"
              className="text-[14px] font-[600]"
              onChange={(event) => update((draft) => void (draft.education[index].school = event.target.value))}
            />
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <MiniField label="Degree">
              <Input
                value={entry.degree}
                placeholder="B.S."
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.education[index].degree = event.target.value))}
              />
            </MiniField>
            <MiniField label="Field">
              <Input
                value={entry.field}
                placeholder="Computer Science"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.education[index].field = event.target.value))}
              />
            </MiniField>
            <MiniField label="Location">
              <Input
                value={entry.location}
                placeholder="City, Country"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.education[index].location = event.target.value))}
              />
            </MiniField>
            <div className="flex items-end gap-2">
              <MiniField label="Start" className="min-w-0 flex-1">
                <MonthInput
                  value={entry.start}
                  onChange={(value) => update((draft) => void (draft.education[index].start = value))}
                />
              </MiniField>
              <MiniField label="End" className="min-w-0 flex-1">
                <MonthInput
                  value={entry.end}
                  onChange={(value) => update((draft) => void (draft.education[index].end = value))}
                />
              </MiniField>
            </div>
          </div>
          <div className="mt-2">
            <MiniField label="Details (optional)">
              <AutoTextarea
                value={entry.details}
                placeholder="GPA, honours, relevant coursework…"
                className="text-[13px]"
                onChange={(event) => update((draft) => void (draft.education[index].details = event.target.value))}
              />
            </MiniField>
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.education.push(emptyEducation()))}>Add education</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Skills                                                                     */
/* -------------------------------------------------------------------------- */

export function SkillsEditor() {
  const skills = useResume().skills
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {skills.map((group, index) => (
        <EntryCard
          key={group.id}
          canMoveUp={index > 0}
          canMoveDown={index < skills.length - 1}
          onMoveUp={() => update((draft) => void (draft.skills = move(draft.skills, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.skills = move(draft.skills, index, 1)))}
          onRemove={() => undoable((draft) => void draft.skills.splice(index, 1), 'Skill group removed')}
          removeLabel="Remove group"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={group.group}
              placeholder="Group name (e.g. Languages)"
              className="text-[13.5px] font-[600]"
              onChange={(event) => update((draft) => void (draft.skills[index].group = event.target.value))}
            />
          </div>
          <div className="mt-1">
            <TagInput
              ariaLabel="Skills, comma separated"
              items={group.items}
              placeholder="TypeScript, React, Node.js"
              onChange={(items) => update((draft) => void (draft.skills[index].items = items))}
            />
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.skills.push(emptySkillGroup()))}>Add skill group</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Projects                                                                   */
/* -------------------------------------------------------------------------- */

export function ProjectsEditor() {
  const projects = useResume().projects
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {projects.map((entry, index) => (
        <EntryCard
          key={entry.id}
          canMoveUp={index > 0}
          canMoveDown={index < projects.length - 1}
          onMoveUp={() => update((draft) => void (draft.projects = move(draft.projects, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.projects = move(draft.projects, index, 1)))}
          onRemove={() => undoable((draft) => void draft.projects.splice(index, 1), 'Project removed')}
          removeLabel="Remove project"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={entry.name}
              placeholder="Project name"
              className="text-[14px] font-[600]"
              onChange={(event) => update((draft) => void (draft.projects[index].name = event.target.value))}
            />
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <MiniField label="Link">
              <Input
                value={entry.url}
                placeholder="github.com/you/project"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.projects[index].url = event.target.value))}
              />
            </MiniField>
            <MiniField label="Stack">
              <TagInput
                ariaLabel="Project stack, comma separated"
                items={entry.tech}
                placeholder="React, Rust"
                onChange={(tech) => update((draft) => void (draft.projects[index].tech = tech))}
              />
            </MiniField>
          </div>
          <div className="mt-2.5">
            <BulletList
              items={entry.bullets}
              placeholder="What it does and why it matters…"
              onChange={(bullets) => update((draft) => void (draft.projects[index].bullets = bullets))}
            />
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.projects.push(emptyProject()))}>Add project</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Certifications                                                             */
/* -------------------------------------------------------------------------- */

export function CertificationsEditor() {
  const certifications = useResume().certifications
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {certifications.map((entry, index) => (
        <EntryCard
          key={entry.id}
          canMoveUp={index > 0}
          canMoveDown={index < certifications.length - 1}
          onMoveUp={() => update((draft) => void (draft.certifications = move(draft.certifications, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.certifications = move(draft.certifications, index, 1)))}
          onRemove={() => undoable((draft) => void draft.certifications.splice(index, 1), 'Certification removed')}
          removeLabel="Remove certification"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={entry.name}
              placeholder="Certification name"
              className="text-[13.5px] font-[600]"
              onChange={(event) => update((draft) => void (draft.certifications[index].name = event.target.value))}
            />
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            <MiniField label="Issuer" className="col-span-2">
              <Input
                value={entry.issuer}
                placeholder="Issuing body"
                className="h-9 text-[13px]"
                onChange={(event) => update((draft) => void (draft.certifications[index].issuer = event.target.value))}
              />
            </MiniField>
            <MiniField label="Date">
              <MonthInput
                value={entry.date}
                onChange={(value) => update((draft) => void (draft.certifications[index].date = value))}
              />
            </MiniField>
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.certifications.push(emptyCertification()))}>
        Add certification
      </AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Languages                                                                  */
/* -------------------------------------------------------------------------- */

export function LanguagesEditor() {
  const languages = useResume().languages
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2">
      {languages.map((entry, index) => (
        <div key={entry.id} className="group flex items-center gap-2">
          <Input
            aria-label="Language"
            value={entry.name}
            placeholder="Spanish"
            className="h-9 flex-1 text-[13px]"
            onChange={(event) => update((draft) => void (draft.languages[index].name = event.target.value))}
          />
          <Input
            aria-label="Proficiency"
            value={entry.level}
            placeholder="Professional"
            className="h-9 flex-1 text-[13px]"
            onChange={(event) => update((draft) => void (draft.languages[index].level = event.target.value))}
          />
          <button
            type="button"
            aria-label="Remove language"
            onClick={() => undoable((draft) => void draft.languages.splice(index, 1), 'Language removed')}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted opacity-0 transition hover:bg-danger-soft hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
          >
            ×
          </button>
        </div>
      ))}
      <AddButton onClick={() => update((draft) => void draft.languages.push(emptyLanguage()))}>Add language</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Custom section                                                             */
/* -------------------------------------------------------------------------- */

export function CustomEditor() {
  const custom = useResume().custom
  const update = useResumeStore((state) => state.update)
  const undoable = useUndoableChange()

  return (
    <div className="flex flex-col gap-2.5">
      {custom.map((entry, index) => (
        <EntryCard
          key={entry.id}
          canMoveUp={index > 0}
          canMoveDown={index < custom.length - 1}
          onMoveUp={() => update((draft) => void (draft.custom = move(draft.custom, index, -1)))}
          onMoveDown={() => update((draft) => void (draft.custom = move(draft.custom, index, 1)))}
          onRemove={() => undoable((draft) => void draft.custom.splice(index, 1), 'Section removed')}
          removeLabel="Remove section"
        >
          <div className="pr-20">
            <AutoTextarea
              ghost
              value={entry.title}
              placeholder="Section title (e.g. Publications)"
              className="text-[14px] font-[600]"
              onChange={(event) => update((draft) => void (draft.custom[index].title = event.target.value))}
            />
          </div>
          <div className="mt-1.5">
            <AutoTextarea
              value={entry.text}
              placeholder="Free-form paragraph (optional)"
              className="text-[13px]"
              onChange={(event) => update((draft) => void (draft.custom[index].text = event.target.value))}
            />
          </div>
          <div className="mt-2.5">
            <BulletList
              items={entry.items}
              placeholder="A bullet point…"
              onChange={(items) => update((draft) => void (draft.custom[index].items = items))}
            />
          </div>
        </EntryCard>
      ))}
      <AddButton onClick={() => update((draft) => void draft.custom.push(emptyCustomSection()))}>Add section</AddButton>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Not used, but keeps ids stable when generating new entries                 */
/* -------------------------------------------------------------------------- */

export function newId() {
  return uid('x')
}
