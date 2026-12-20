import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { useAppStore, isAiConfigured } from '@/lib/app-store'
import { useResume, useResumeStore } from '@/lib/store'
import { extractResumeWithAi } from '@/lib/ai-client'
import type { ExtractedFile } from '@/lib/extract'
import { adoptContent, mergeResume } from '@/lib/merge'
import type { Resume } from '@/lib/schema'
import { toast } from '@/lib/toast-store'
import { cn, pluralize } from '@/lib/utils'
import { Dropzone } from '@/components/upload/Dropzone'
import { AutoTextarea, Badge, Button } from '@/components/ui/primitives'
import { usePageTitle } from '@/hooks/use-page-title'

type Stage = 'input' | 'working' | 'review'

const WORKING_LINES = [
  'Reading the document…',
  'Finding roles and dates…',
  'Lifting out the achievements…',
  'Tidying the structure…',
]

export function ImportPage() {
  usePageTitle('Import')
  const navigate = useNavigate()
  const resume = useResume()
  const ai = useAppStore((state) => state.ai)
  const configured = isAiConfigured(ai)

  const [stage, setStage] = useState<Stage>('input')
  const [file, setFile] = useState<ExtractedFile | null>(null)
  const [readError, setReadError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [pasted, setPasted] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [parsed, setParsed] = useState<Resume | null>(null)
  const [workingLine, setWorkingLine] = useState(WORKING_LINES[0])
  const [showText, setShowText] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (stage !== 'working') return
    let index = 0
    setWorkingLine(WORKING_LINES[0])
    const timer = setInterval(() => {
      index = (index + 1) % WORKING_LINES.length
      setWorkingLine(WORKING_LINES[index])
    }, 1600)
    return () => clearInterval(timer)
  }, [stage])

  const handleFile = async (chosen: File) => {
    setReadError(null)
    setFile(null)
    setReading(true)
    try {
      const { extractTextFromFile } = await import('@/lib/extract')
      const extracted = await extractTextFromFile(chosen)
      setFile(extracted)
      setShowPaste(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not read that file.'
      setReadError(message)
      toast.error('Could not read the file', message)
    } finally {
      setReading(false)
    }
  }

  const text = file?.text ?? pasted
  const canParse = text.trim().length > 60 && configured

  const runParse = async () => {
    setError(null)
    setStage('working')
    try {
      const result = await extractResumeWithAi(text, ai)
      setParsed(result)
      setStage('review')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Parsing failed.'
      setError(message)
      setStage('input')
      toast.error('The AI could not parse that', message)
    }
  }

  const applyReplace = () => {
    if (!parsed) return
    useResumeStore.getState().replace(adoptContent(resume, parsed))
    toast.success('Resume replaced', 'Your template and style were kept.')
    navigate('/editor')
  }

  const applyMerge = () => {
    if (!parsed) return
    useResumeStore.getState().replace(mergeResume(resume, parsed))
    toast.success('Merged into your resume', 'Duplicates were skipped.')
    navigate('/editor')
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 pb-24 sm:px-6">
        <header className="mb-6">
          <Link
            to="/editor"
            className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-[550] text-muted transition hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Back to editor
          </Link>
          <h1 className="text-[26px] font-[700] tracking-tight text-ink">Import your current resume</h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-muted">
            Drop a file and we&apos;ll rebuild it as editable structured data. The file itself never leaves this
            browser — only the extracted text is sent to your AI provider.
          </p>
        </header>

        {!configured ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-warning-soft px-4 py-3">
            <p className="text-[12.5px] leading-relaxed text-ink-soft">
              <span className="font-[650]">An AI provider is needed for parsing.</span> Add a key in Settings — it is
              stored only in this browser.
            </p>
            <Link to="/settings">
              <Button size="sm">Open settings</Button>
            </Link>
          </div>
        ) : null}

        <AnimatePresence mode="wait">
          {stage === 'input' ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-4"
            >
              <Dropzone onFile={handleFile} title="Drop your resume here" busy={reading} disabled={stage !== 'input'} />

              {readError ? (
                <p className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-soft">
                  {readError}
                </p>
              ) : null}

              <AnimatePresence>
                {file ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="card p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                        <FileText className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-[600] text-ink">{file.fileName}</p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          {file.kind.toUpperCase()} · {pluralize(file.pages, 'page')} ·{' '}
                          {(file.bytes / 1024).toFixed(0)} KB · {file.text.length.toLocaleString()} chars
                        </p>
                      </div>
                      <Badge tone="success">
                        <Check className="size-3" /> Read
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowText((value) => !value)}
                      className="mt-3 flex items-center gap-1 text-[12px] font-[550] text-muted transition hover:text-ink"
                    >
                      <ChevronDown className={cn('size-3.5 transition-transform', showText && 'rotate-180')} />
                      {showText ? 'Hide extracted text' : 'Preview extracted text'}
                    </button>
                    <AnimatePresence initial={false}>
                      {showText ? (
                        <motion.pre
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-bg p-3 font-sans text-[11.5px] leading-relaxed text-ink-soft"
                        >
                          {file.text.slice(0, 4000)}
                        </motion.pre>
                      ) : null}
                    </AnimatePresence>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <div className="card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowPaste((value) => !value)}
                  className="flex w-full items-center justify-between px-4 py-3 text-[13px] font-[550] text-ink-soft"
                >
                  <span className="flex items-center gap-2">
                    <Wand2 className="size-4 text-muted" />
                    Or paste the text instead
                  </span>
                  <ChevronDown className={cn('size-4 text-muted transition-transform', showPaste && 'rotate-180')} />
                </button>
                <AnimatePresence initial={false}>
                  {showPaste ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-line px-4 py-3">
                        <AutoTextarea
                          value={pasted}
                          onChange={(event) => {
                            setPasted(event.target.value)
                            setFile(null)
                          }}
                          placeholder="Paste your whole resume here…"
                          className="min-h-40 font-sans text-[13px]"
                        />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {error ? (
                <p className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-[12.5px] text-ink-soft">
                  {error}
                </p>
              ) : null}

              <Button size="lg" disabled={!canParse} onClick={runParse} className="w-full">
                <Sparkles className="size-4" />
                Parse with AI
                <ArrowRight className="size-4" />
              </Button>
              {!canParse ? (
                <p className="text-center text-[11.5px] text-muted">
                  {text.trim().length > 60 ? 'Add an AI key in Settings to continue.' : 'Upload a file or paste at least a paragraph.'}
                </p>
              ) : null}
            </motion.div>
          ) : null}

          {stage === 'working' ? (
            <motion.div
              key="working"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="card relative overflow-hidden p-10 text-center"
            >
              <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-line">
                <motion.div
                  className="h-full w-1/3 bg-accent"
                  animate={{ x: ['-100%', '300%'] }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                />
              </div>
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
                <Loader2 className="size-5 animate-spin" />
              </span>
              <p className="mt-4 text-[14px] font-[600] text-ink">Structuring your resume</p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={workingLine}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-1 text-[12.5px] text-muted"
                >
                  {workingLine}
                </motion.p>
              </AnimatePresence>
            </motion.div>
          ) : null}

          {stage === 'review' && parsed ? (
            <motion.div
              key="review"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex flex-col gap-4"
            >
              <div className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-[650] uppercase tracking-[0.1em] text-muted">Detected</p>
                    <h2 className="mt-1 text-[20px] font-[700] tracking-tight text-ink">
                      {parsed.basics.fullName || 'Unnamed candidate'}
                    </h2>
                    <p className="text-[13px] text-muted">{parsed.basics.headline || 'No headline found'}</p>
                  </div>
                  <Badge tone="accent">
                    <Sparkles className="size-3" /> Parsed
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label="Roles" value={parsed.experience.length} />
                  <Stat label="Education" value={parsed.education.length} />
                  <Stat label="Skill groups" value={parsed.skills.length} />
                  <Stat
                    label="Bullets"
                    value={parsed.experience.reduce((total, item) => total + item.bullets.length, 0)}
                  />
                </div>

                {parsed.summary ? (
                  <p className="mt-4 line-clamp-4 rounded-xl bg-bg p-3 text-[12.5px] leading-relaxed text-ink-soft">
                    {parsed.summary}
                  </p>
                ) : null}
              </div>

              <div className="card p-5">
                <p className="text-[13px] font-[600] text-ink">How should we apply it?</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Replacing swaps all content but keeps your chosen template and styling. Merging adds anything new
                  and skips duplicates.
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <Button size="md" onClick={applyReplace}>
                    <Layers className="size-4" />
                    Replace my resume
                  </Button>
                  <Button size="md" variant="secondary" onClick={applyMerge}>
                    <ArrowRight className="size-4" />
                    Merge into current
                  </Button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStage('input')
                    setParsed(null)
                  }}
                  className="mt-3 flex items-center gap-1.5 text-[12px] font-[550] text-muted transition hover:text-ink"
                >
                  <RefreshCw className="size-3.5" />
                  Start over
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-bg/60 px-3 py-2">
      <p className="text-[18px] font-[650] tabular-nums leading-tight text-ink">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  )
}
