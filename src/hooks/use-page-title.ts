import { useEffect } from 'react'

export function usePageTitle(title: string) {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} · ResumeCraft` : 'ResumeCraft'
    return () => {
      document.title = previous
    }
  }, [title])
}
