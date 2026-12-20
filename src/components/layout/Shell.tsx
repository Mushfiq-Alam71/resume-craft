import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, Home, LayoutTemplate, ImageUp, FileUp, Settings2, Moon, Sun, Monitor, Check } from 'lucide-react'
import { cn, formatRelative } from '@/lib/utils'
import { useSaveStatus } from '@/lib/store'
import { useAppStore } from '@/lib/app-store'
import { Segmented } from '@/components/ui/primitives'

const NAV = [
  { to: '/', label: 'Home', shortLabel: 'Home', icon: Home, end: true },
  { to: '/editor', label: 'Editor', shortLabel: 'Editor', icon: FileText },
  { to: '/templates', label: 'Templates', shortLabel: 'Templates', icon: LayoutTemplate },
  { to: '/import', label: 'Import', shortLabel: 'Import', icon: FileUp },
  { to: '/design', label: 'From design', shortLabel: 'Design', icon: ImageUp },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings2 },
]

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-xl pr-2 transition-opacity hover:opacity-80">
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-xl bg-accent text-accent-ink shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
          <path
            d="M7 3.5h7L18 7.5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Z"
            fill="currentColor"
            opacity="0.95"
          />
          <path d="M14 3.5v4.5h4" fill="#fff" opacity="0.35" />
          <path d="M9 12h6M9 15.5h6M9 8.5h2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        </svg>
      </span>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap text-[15px] font-[700] tracking-tight text-ink">ResumeCraft</span>
          <span className="mt-0.5 hidden whitespace-nowrap text-[10.5px] font-[550] uppercase tracking-[0.14em] text-muted sm:block">
            Personal studio
          </span>
        </span>
      )}
    </Link>
  )
}

export function SaveStatus() {
  const status = useSaveStatus((state) => state.status)
  const savedAt = useSaveStatus((state) => state.savedAt)
  const [, tick] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => tick((n) => n + 1), 15000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex items-center gap-2 text-[12px] font-[500] text-muted">
      <span className="relative grid size-4 place-items-center">
        {status === 'saving' ? (
          <span className="size-2 animate-pulse rounded-full bg-warning" />
        ) : status === 'saved' ? (
          <Check className="size-3.5 text-success" />
        ) : (
          <span className="size-1.5 rounded-full bg-line-strong" />
        )}
      </span>
      <span className="tabular-nums">
        {status === 'saving' ? 'Saving…' : status === 'saved' ? `Saved ${formatRelative(savedAt)}` : 'All changes stored locally'}
      </span>
    </div>
  )
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { themeMode, setThemeMode } = useAppStore()
  if (compact) {
    const next = themeMode === 'light' ? 'dark' : themeMode === 'dark' ? 'system' : 'light'
    const Icon = themeMode === 'light' ? Sun : themeMode === 'dark' ? Moon : Monitor
    return (
      <button
        type="button"
        onClick={() => setThemeMode(next)}
        aria-label={`Appearance: ${themeMode}. Click for ${next}.`}
        className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-bg hover:text-ink"
      >
        <Icon className="size-4" />
      </button>
    )
  }
  return (
    <Segmented
      value={themeMode}
      onChange={(value) => setThemeMode(value)}
      size="sm"
      options={[
        { value: 'light', label: <Sun className="size-3.5" />, title: 'Light' },
        { value: 'dark', label: <Moon className="size-3.5" />, title: 'Dark' },
        { value: 'system', label: <Monitor className="size-3.5" />, title: 'System' },
      ]}
    />
  )
}

function NavItem({ item, onNavigate }: { item: (typeof NAV)[number]; onNavigate?: () => void }) {
  const location = useLocation()
  const active = item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-[550] transition-colors',
        active ? 'text-ink' : 'text-muted hover:bg-bg hover:text-ink',
      )}
    >
      {active ? (
        <motion.span
          layoutId="nav-active"
          className="absolute inset-0 rounded-xl border border-line bg-surface shadow-xs"
          transition={{ type: 'spring', stiffness: 520, damping: 40 }}
        />
      ) : null}
      <item.icon className={cn('relative z-10 size-[17px]', active ? 'text-accent' : 'text-muted group-hover:text-ink')} />
      <span className="relative z-10">{item.label}</span>
    </Link>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      {/* Desktop rail */}
      <aside className="hidden w-[236px] shrink-0 flex-col border-r border-line bg-bg/60 px-4 py-5 md:flex">
        <Logo />
        <nav className="mt-7 flex flex-col gap-1">
          {NAV.map((item) => (
            <NavItem key={item.to} item={item} />
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 pt-6">
          <SaveStatus />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-[550] uppercase tracking-[0.12em] text-muted">Appearance</span>
            <ThemeToggle />
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            Everything stays in this browser. Export a backup from Settings.
          </p>
        </div>
      </aside>

      {/* Mobile chrome */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-bg/80 px-4 backdrop-blur md:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle compact />
          </div>
        </header>

        <main className="relative min-h-0 flex-1">{children}</main>

        <nav className="flex shrink-0 items-stretch justify-around border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          {NAV.map((item) => {
            const active = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex flex-1 flex-col items-center gap-1 px-0.5 py-2.5 text-[10px] font-[550] transition-colors',
                  active ? 'text-accent' : 'text-muted',
                )}
              >
                <item.icon className="size-[18px]" />
                {item.shortLabel}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
