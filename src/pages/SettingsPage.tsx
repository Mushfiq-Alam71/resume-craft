import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  Download,
  Eye,
  EyeOff,
  HardDriveDownload,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
} from 'lucide-react'
import { PROVIDER_PRESETS, isAiConfigured, useAppStore, type AiProvider } from '@/lib/app-store'
import { useResume, useResumeStore } from '@/lib/store'
import { useTemplateStore } from '@/lib/template-store'
import { buildBackup, readBackup } from '@/lib/backup'
import { testAiConnection } from '@/lib/ai-client'
import { toast } from '@/lib/toast-store'
import { cn, downloadFile } from '@/lib/utils'
import { Badge, Button, Field, Input, Segmented } from '@/components/ui/primitives'
import { ConfirmDialog } from '@/components/ui/overlays'
import { SaveStatus, ThemeToggle } from '@/components/layout/Shell'
import { usePageTitle } from '@/hooks/use-page-title'

const MODEL_SUGGESTIONS: Record<AiProvider, string[]> = {
  openai: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini'],
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro'],
  anthropic: ['claude-sonnet-4-5', 'claude-haiku-4-5'],
  ollama: ['qwen3:8b', 'llama3.2', 'mistral'],
}

export function SettingsPage() {
  usePageTitle('Settings')
  const { ai, setAi, setProvider } = useAppStore()
  const resume = useResume()
  const replace = useResumeStore((state) => state.replace)
  const resetToSample = useResumeStore((state) => state.resetToSample)
  const addTemplate = useTemplateStore((state) => state.add)

  const [showKey, setShowKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  const preset = PROVIDER_PRESETS[ai.provider]
  const configured = isAiConfigured(ai)

  const runTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await testAiConnection(ai)
      setTestResult({ ok: true, message: `Connected in ${result.ms} ms — “${result.reply.trim().slice(0, 40)}”` })
    } catch (error) {
      setTestResult({ ok: false, message: error instanceof Error ? error.message : 'Connection failed.' })
    } finally {
      setTesting(false)
    }
  }

  const exportBackup = () => {
    const backup = buildBackup(resume)
    downloadFile(
      `resumecraft-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
    )
    toast.success('Backup downloaded', 'Resume, style and custom templates included.')
  }

  const importBackup = async (file: File) => {
    try {
      const parsed = readBackup(await file.text())
      replace(parsed.resume)
      for (const template of parsed.templates) {
        addTemplate({
          name: template.name,
          blurb: template.blurb,
          html: template.html,
          css: template.css,
          hasSidebar: template.hasSidebar,
          supportsPhoto: template.supportsPhoto,
          shortSocialLinks: template.shortSocialLinks,
          defaults: template.defaults,
          sectionLabels: template.sectionLabels,
          sidebarDefaults: template.sidebarDefaults,
        })
      }
      toast.success('Backup restored', `${parsed.templates.length} template(s) imported.`)
    } catch (error) {
      toast.error('Restore failed', error instanceof Error ? error.message : 'Invalid backup file.')
    }
  }

  const storageBytes = (() => {
    try {
      let total = 0
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (!key?.startsWith('rc-')) continue
        total += (localStorage.getItem(key) ?? '').length * 2
      }
      return total
    } catch {
      return 0
    }
  })()

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 pb-24 sm:px-6">
        <header className="mb-6">
          <h1 className="text-[26px] font-[700] tracking-tight text-ink">Settings</h1>
          <p className="mt-1.5 text-[13.5px] text-muted">
            Everything here lives in this browser. Nothing is uploaded except the text you explicitly send to an AI.
          </p>
        </header>

        <div className="flex flex-col gap-5">
          {/* AI provider */}
          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Sparkles className="size-5" />
                </span>
                <div>
                  <h2 className="text-[15px] font-[650] text-ink">AI provider</h2>
                  <p className="text-[12.5px] text-muted">Used for resume parsing and design generation.</p>
                </div>
              </div>
              <Badge tone={configured ? 'success' : 'neutral'}>
                {configured ? (
                  <>
                    <Check className="size-3" /> Ready
                  </>
                ) : (
                  'Not configured'
                )}
              </Badge>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(PROVIDER_PRESETS) as AiProvider[]).map((provider) => {
                const item = PROVIDER_PRESETS[provider]
                const active = ai.provider === provider
                return (
                  <button
                    key={provider}
                    type="button"
                    onClick={() => {
                      setProvider(provider)
                      setTestResult(null)
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-left transition',
                      active
                        ? 'border-accent bg-accent-soft/70 text-ink shadow-xs'
                        : 'border-line text-ink-soft hover:border-line-strong hover:bg-bg',
                    )}
                  >
                    <span className="block text-[12.5px] font-[650]">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[10.5px] text-muted">{item.model}</span>
                  </button>
                )
              })}
            </div>

            <p className="mt-3 rounded-xl bg-bg px-3 py-2 text-[11.5px] leading-relaxed text-muted">{preset.hint}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Base URL" hint="Point this at a proxy or self-hosted model if you use one.">
                <Input
                  value={ai.baseUrl}
                  onChange={(event) => setAi({ baseUrl: event.target.value })}
                  placeholder="https://api.openai.com/v1"
                  className="h-9 font-mono text-[12px]"
                />
              </Field>
              <Field label="Model">
                <Input
                  value={ai.model}
                  onChange={(event) => setAi({ model: event.target.value })}
                  placeholder="model id"
                  className="h-9 font-mono text-[12px]"
                />
              </Field>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {MODEL_SUGGESTIONS[ai.provider].map((model) => (
                <button
                  key={model}
                  type="button"
                  onClick={() => setAi({ model })}
                  className={cn(
                    'rounded-full border px-2 py-0.5 font-mono text-[10.5px] transition',
                    ai.model === model
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line text-muted hover:border-line-strong hover:text-ink',
                  )}
                >
                  {model}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Vision model (design import)">
                <Input
                  value={ai.visionModel}
                  onChange={(event) => setAi({ visionModel: event.target.value })}
                  placeholder="must accept images"
                  className="h-9 font-mono text-[12px]"
                />
              </Field>
              <Field
                label="API key"
                hint="Stored in localStorage on this device and sent only to your provider through the local API. Use the trash icon to delete it."
              >
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                  <Input
                    type={showKey ? 'text' : 'password'}
                    value={ai.apiKey}
                    onChange={(event) => setAi({ apiKey: event.target.value })}
                    placeholder={preset.keyLabel}
                    autoComplete="off"
                    className="h-9 pl-8 pr-16 font-mono text-[12px]"
                  />
                  <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setShowKey((value) => !value)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      className="grid size-6 place-items-center rounded-md text-muted transition hover:bg-bg hover:text-ink"
                    >
                      {showKey ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(true)}
                      disabled={!ai.apiKey}
                      aria-label="Delete API key"
                      title="Delete saved API key"
                      className="grid size-6 place-items-center rounded-md text-muted transition hover:bg-danger-soft hover:text-danger disabled:pointer-events-none disabled:opacity-35"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </Field>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="secondary" size="sm" onClick={runTest} loading={testing}>
                {testing ? 'Testing…' : 'Test connection'}
              </Button>
              {testResult ? (
                <p
                  className={cn(
                    'flex items-center gap-1.5 text-[12px]',
                    testResult.ok ? 'text-success' : 'max-w-full text-danger',
                  )}
                >
                  {testResult.ok ? (
                    <Check className="size-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="size-3.5 shrink-0" />
                  )}
                  <span className="line-clamp-2">{testResult.message}</span>
                </p>
              ) : (
                <p className="text-[11.5px] text-muted">
                  No key yet?{' '}
                  <a
                    className="font-[550] text-accent hover:underline"
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Gemini has a free tier
                  </a>
                  .
                </p>
              )}
            </div>
          </section>

          {/* Appearance */}
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <ZoomIn className="size-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-[650] text-ink">Appearance</h2>
                <p className="text-[12.5px] text-muted">The app follows your system theme by default.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <ThemeToggle />
              <SaveStatus />
            </div>
          </section>

          {/* Data */}
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                <HardDriveDownload className="size-5" />
              </span>
              <div>
                <h2 className="text-[15px] font-[650] text-ink">Your data</h2>
                <p className="text-[12.5px] text-muted">
                  Stored locally · {(storageBytes / 1024).toFixed(0)} KB used · last saved{' '}
                  {new Date(resume.meta.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Button
                id="download-backup"
                data-testid="download-backup"
                variant="secondary"
                size="sm"
                onClick={exportBackup}
              >
                <Download className="size-3.5" />
                Download backup
              </Button>
              <input
                ref={importRef}
                id="restore-backup-input"
                data-testid="restore-backup-input"
                type="file"
                accept=".json,application/json"
                aria-label="Backup file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) importBackup(file)
                  event.target.value = ''
                }}
              />
              <Button
                id="restore-backup"
                data-testid="restore-backup"
                variant="secondary"
                size="sm"
                onClick={() => importRef.current?.click()}
              >
                <Upload className="size-3.5" />
                Restore backup
              </Button>
              <Button
                id="reset-to-sample"
                data-testid="reset-to-sample"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmReset(true)}
              >
                <RefreshCw className="size-3.5" />
                Reset to sample
              </Button>
              <Button
                id="clear-local-data"
                data-testid="clear-local-data"
                variant="ghost"
                size="sm"
                className="text-danger hover:bg-danger-soft"
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 className="size-3.5" />
                Clear local data
              </Button>
            </div>

            <p className="mt-3 flex items-start gap-2 rounded-xl bg-bg px-3 py-2 text-[11.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
              No accounts, no analytics, no server-side storage. Because browsers keep their own copy, download a
              backup before switching devices or clearing site data.
            </p>
          </section>

          {/* How it works */}
          <section className="card p-5">
            <h2 className="text-[15px] font-[650] text-ink">Printing & PDFs</h2>
            <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                Click <span className="font-[600] text-ink-soft">PDF</span> in the editor to download an exact
                A4 copy — 210 × 297 mm with no margins. It is printed by a headless Chrome/Edge, so no print
                dialog ever opens.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                On a hosted deployment, the server uses a bundled Chromium, so the PDF downloads the same way on
                Vercel as it does locally.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                To put it on paper, open the downloaded PDF and print at 100% on A4.
              </li>
              <li className="flex gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                The PDF keeps real selectable text, so applicant tracking systems can read it.
              </li>
            </ul>
            <p className="mt-4 text-[11.5px] text-muted">
              Want your resume to look exactly like a design you saw?{' '}
              <Link to="/design" className="font-[550] text-accent hover:underline">
                Build a template from a screenshot
              </Link>
              .
            </p>
          </section>

          <p className="pb-2 text-center text-[11px] text-muted">
            ResumeCraft · personal build · {new Date().getFullYear()}
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteKey}
        onClose={() => setConfirmDeleteKey(false)}
        title="Delete the saved API key?"
        description={`The key will be removed from this browser. ResumeCraft won’t be able to use ${preset.label} until you paste a key again.`}
        confirmLabel="Delete key"
        tone="danger"
        onConfirm={() => {
          setAi({ apiKey: '' })
          setTestResult(null)
          setShowKey(false)
          toast.success('API key deleted', 'Removed from this browser.')
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset to the sample resume?"
        description="Your current content will be replaced. Download a backup first if you want to keep it."
        confirmLabel="Reset content"
        tone="danger"
        onConfirm={() => {
          resetToSample()
          toast.success('Sample resume restored')
        }}
      />
      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear everything on this device?"
        description="Resume, templates, settings and API keys stored in this browser will be deleted. This cannot be undone."
        confirmLabel="Delete local data"
        tone="danger"
        onConfirm={() => {
          try {
            Object.keys(localStorage)
              .filter((key) => key.startsWith('rc-'))
              .forEach((key) => localStorage.removeItem(key))
          } catch {
            /* ignore */
          }
          window.location.reload()
        }}
      />
    </div>
  )
}
