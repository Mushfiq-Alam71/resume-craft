import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { parseResume, type Resume } from './schema'
import { sampleResume } from './sample'
import { toast } from './toast-store'

/* -------------------------------------------------------------------------- */
/*  Save status – a tiny separate store so the main store never re-renders      */
/*  just because we blinked.                                                   */
/* -------------------------------------------------------------------------- */

type SaveStatus = {
  status: 'idle' | 'saving' | 'saved'
  savedAt: number
  markSaving: () => void
  markSaved: () => void
}

export const useSaveStatus = create<SaveStatus>((set) => ({
  status: 'idle',
  savedAt: 0,
  markSaving: () => set({ status: 'saving' }),
  markSaved: () => set({ status: 'saved', savedAt: Date.now() }),
}))

/* -------------------------------------------------------------------------- */
/*  Debounced persistence                                                      */
/* -------------------------------------------------------------------------- */

const STORAGE_KEY = 'rc-resume-v1'
let writeTimer: ReturnType<typeof setTimeout> | undefined

const debouncedStorage = {
  getItem: (name: string) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string) => {
    useSaveStatus.getState().markSaving()
    if (writeTimer) clearTimeout(writeTimer)
    writeTimer = setTimeout(() => {
      try {
        localStorage.setItem(name, value)
        useSaveStatus.getState().markSaved()
      } catch {
        useSaveStatus.getState().markSaved()
        toast.error('Could not save', 'Browser storage is full — remove a photo or some content and try again.')
      }
    }, 400)
  },
  removeItem: (name: string) => {
    try {
      localStorage.removeItem(name)
    } catch {
      /* ignore */
    }
  },
}

/* -------------------------------------------------------------------------- */
/*  Resume store                                                               */
/* -------------------------------------------------------------------------- */

type ResumeStore = {
  resume: Resume
  /** Mutate a draft. Callers get full type safety at the call site. */
  update: (recipe: (draft: Resume) => void) => void
  /** Swap the entire document (import, reset, restore). */
  replace: (resume: Resume) => void
  resetToSample: () => void
}

export const useResumeStore = create<ResumeStore>()(
  persist(
    (set) => ({
      resume: sampleResume,
      update: (recipe) =>
        set((state) => {
          const draft = structuredClone(state.resume)
          recipe(draft)
          draft.meta.updatedAt = new Date().toISOString()
          return { resume: draft }
        }),
      replace: (resume) =>
        set(() => ({
          resume: { ...parseResume(resume), meta: { ...resume.meta, updatedAt: new Date().toISOString() } },
        })),
      resetToSample: () => set(() => ({ resume: structuredClone(sampleResume) })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => debouncedStorage),
      partialize: (state) => ({ resume: state.resume }),
      merge: (persisted, current) => {
        const saved = (persisted as { resume?: unknown } | undefined)?.resume
        return { ...current, resume: saved ? parseResume(saved) : current.resume }
      },
    },
  ),
)

export function useResume() {
  return useResumeStore((state) => state.resume)
}
