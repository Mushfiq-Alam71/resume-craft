import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

type Props = { children: ReactNode }
type State = { error: Error | null }

/** Keeps a rendering bug from taking the whole studio down. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ResumeCraft crashed:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="grid h-dvh place-items-center bg-bg p-6">
        <div className="card w-full max-w-md p-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
            <AlertTriangle className="size-5" />
          </span>
          <h1 className="mt-4 text-[17px] font-[650] text-ink">Something broke while drawing the page</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            Your resume is still saved in this browser. Reloading usually fixes it.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-bg p-3 text-left font-mono text-[11px] text-ink-soft">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-[600] text-accent-ink"
          >
            <RefreshCw className="size-4" />
            Reload
          </button>
        </div>
      </div>
    )
  }
}
