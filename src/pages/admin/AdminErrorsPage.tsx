import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { deleteClientError, fetchClientErrors } from '@/services/admin'
import { formatDateTime } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export function AdminErrorsPage() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['admin-errors'], queryFn: fetchClientErrors })
  const mutation = useMutation({
    mutationFn: deleteClientError,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-errors'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]),
  })

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Erros do site"
        description="Falhas no navegador de clientes e visitantes. As antigas, sem repetição há 30 dias, saem quando entra um erro novo."
      />
      {mutation.isError ? (
        <p className="mt-4 text-red-700 dark:text-red-300" role="alert">
          {errorMessage(mutation.error, 'Não foi possível apagar.')}
        </p>
      ) : null}
      {query.data.length === 0 ? (
        <p className="mt-8 text-slate-600 dark:text-slate-400">Nenhum erro registrado.</p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {query.data.map((e) => (
            <li key={e.id} className="py-5">
              <div className="flex items-start justify-between gap-4">
                <p className="min-w-0 break-words font-semibold">{e.message}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  loading={mutation.isPending && mutation.variables === e.id}
                  onClick={() => mutation.mutate(e.id)}
                >
                  Resolvido
                </Button>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {e.occurrences === 1 ? '1 vez' : `${e.occurrences} vezes`}, a última em{' '}
                {formatDateTime(e.last_seen_at)}
                {e.path ? `, na página ${e.path}` : ''}
              </p>
              {e.stack || e.browser ? (
                <details className="mt-2 text-sm">
                  <summary className="w-fit cursor-pointer">Detalhes técnicos</summary>
                  <p className="mt-2 break-words text-slate-600 dark:text-slate-400">{e.browser}</p>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs dark:bg-slate-900">
                    {e.stack}
                  </pre>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
