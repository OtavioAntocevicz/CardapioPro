import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { errorMessage } from '@/utils/errors'

export function PageLoading() {
  return (
    <div className="flex justify-center py-24">
      <Spinner />
    </div>
  )
}

export function PageError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-start gap-4" role="alert">
      <h2>Não deu para carregar</h2>
      <p className="text-muted">{errorMessage(error, 'Verifique sua internet e tente de novo.')}</p>
      <Button onClick={onRetry ?? (() => window.location.reload())}>Tentar de novo</Button>
    </div>
  )
}
