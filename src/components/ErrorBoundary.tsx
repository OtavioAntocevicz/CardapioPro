import { Button } from '@/components/ui/Button'
import { logError } from '@/services/errorLog'
import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }

type State = {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logError(error)
    console.error('[CardápioPro ErrorBoundary]', error.message, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="wrap flex min-h-dvh items-center justify-center">
          <div className="card max-w-lg space-y-4">
            <h1>Algo deu errado</h1>
            <p className="text-muted">Recarregue a página para continuar. O que já foi salvo está guardado.</p>
            {import.meta.env.DEV && this.state.error ? (
              <pre className="max-h-32 overflow-auto rounded-2xl bg-paper p-3 text-sm text-danger">
                {this.state.error.message}
              </pre>
            ) : null}
            <Button onClick={() => window.location.reload()}>Recarregar página</Button>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
