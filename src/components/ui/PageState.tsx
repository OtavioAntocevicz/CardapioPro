import { Spinner } from '@/components/ui/Spinner'
import { errorMessage } from '@/utils/errors'

export function PageLoading() {
  return (
    <div className="flex justify-center py-20">
      <Spinner />
    </div>
  )
}

export function PageError({ error }: { error: unknown }) {
  return (
    <p className="text-red-700 dark:text-red-300" role="alert">
      Não foi possível carregar. {errorMessage(error, 'Atualize a página.')}
    </p>
  )
}
