import { useEffect } from 'react'
import { useAppStore } from '@/lib/app-store'

/** Keeps the <html class="dark"> state and the pre-paint hint in sync. */
export function useApplyThemeMode() {
  const mode = useAppStore((state) => state.themeMode)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = mode === 'dark' || (mode === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      try {
        localStorage.setItem('rc-theme', mode)
      } catch {
        /* ignore */
      }
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#12141c' : '#faf9f7')
    }
    apply()
    if (mode !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [mode])
}
