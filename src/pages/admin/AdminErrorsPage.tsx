import { Button } from '@/components/ui/Button'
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
    <section className="card">
      <h1>Erros do site</h1>
      <p className="mb-3.5 mt-2 max-w-[64ch] text-muted">
        Falhas no navegador de clientes e visitantes. As que não se repetem em 30 dias saem quando entra um erro novo.
      </p>
      {mutation.isError ? (
        <p className="field-error" role="alert">
          {errorMessage(mutation.error, 'Não deu para apagar. Tente de novo.')}
        </p>
      ) : null}
      {query.data.length === 0 ? <p className="py-4">Nenhum erro registrado.</p> : null}
      <ul>
        {query.data.map((e) => (
          <li key={e.id} className="border-t border-line py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <strong className="[overflow-wrap:anywhere]">{e.message}</strong>
                <p className="text-muted">
                  {e.occurrences === 1 ? '1 vez' : `${e.occurrences} vezes`}, a última em{' '}
                  {formatDateTime(e.last_seen_at)}
                  {e.path ? `, na página ${e.path}` : ''}
                </p>
              </div>
              <Button
                variant="quiet"
                className="shrink-0"
                loading={mutation.isPending && mutation.variables === e.id}
                onClick={() => mutation.mutate(e.id)}
              >
                Resolvido
              </Button>
            </div>
            {e.stack || e.browser ? (
              <details>
                <summary className="flex min-h-11 w-fit items-center font-semibold">Detalhes técnicos</summary>
                <p className="text-muted [overflow-wrap:anywhere]">{e.browser}</p>
                <pre className="mt-2 overflow-x-auto rounded-2xl bg-paper p-4 text-sm">{e.stack}</pre>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
