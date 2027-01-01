import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Field'
import { PageError } from '@/components/ui/PageState'
import { fetchRestaurantNote, saveRestaurantNote } from '@/services/admin'
import { showToast } from '@/store/toastStore'
import { formatDateTime } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

export function NotesCard({ restaurantId }: { restaurantId: string }) {
  const qc = useQueryClient()
  const queryKey = ['admin-note', restaurantId]
  const query = useQuery({ queryKey, queryFn: () => fetchRestaurantNote(restaurantId) })
  /** `null` enquanto nada foi digitado. */
  const [draft, setDraft] = useState<string | null>(null)
  const saved = query.data?.body ?? ''
  const text = draft ?? saved

  const mutation = useMutation({
    mutationFn: (body: string) => saveRestaurantNote(restaurantId, body),
    onSuccess: async (_, body) => {
      showToast('Anotações salvas')
      await qc.invalidateQueries({ queryKey })
      // Mantém o que foi digitado enquanto salvava.
      setDraft((current) => (current === body ? null : current))
    },
  })

  if (query.isError) return <PageError error={query.error} onRetry={() => void query.refetch()} />

  return (
    <section className="card">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          mutation.mutate(text)
        }}
      >
        <Textarea
          label="Anotações"
          hint="Só você vê."
          placeholder="Ex.: fechado por R$ 30 até março, indicação do João"
          rows={4}
          maxLength={4000}
          disabled={query.isPending}
          value={text}
          onChange={(e) => setDraft(e.target.value)}
          error={mutation.isError ? errorMessage(mutation.error, 'Não deu para salvar. Tente de novo.') : null}
        />
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button type="submit" loading={mutation.isPending} disabled={text === saved}>
            Salvar anotações
          </Button>
          {query.data ? (
            <span className="text-muted tabular-nums">Salvo em {formatDateTime(query.data.updated_at)}</span>
          ) : null}
        </div>
      </form>
    </section>
  )
}
