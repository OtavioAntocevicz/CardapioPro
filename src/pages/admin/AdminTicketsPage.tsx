import { PageHeader } from '@/components/ui/PageHeader'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { Select } from '@/components/ui/Select'
import {
  fetchSupportNotificationsAdmin,
  updateSupportNotificationStatus,
} from '@/services/supportNotifications'
import type { SupportNotificationStatus } from '@/types/database'
import { formatDateTime } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { formatPhone, parsePhone, whatsappUrl } from '@/utils/phone'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const STATUS_OPTIONS: { id: SupportNotificationStatus; label: string }[] = [
  { id: 'new', label: 'Novo' },
  { id: 'in_progress', label: 'Em atendimento' },
  { id: 'done', label: 'Finalizado' },
]

export function AdminTicketsPage() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['admin-tickets'], queryFn: fetchSupportNotificationsAdmin })
  const [showDone, setShowDone] = useState(false)

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SupportNotificationStatus }) =>
      updateSupportNotificationStatus(id, status),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-tickets'] }),
        qc.invalidateQueries({ queryKey: ['admin-overview'] }),
      ]),
  })

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />
  const tickets = query.data.filter((t) => showDone || t.status !== 'done')

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Chamados" description="Pedidos de plano e de suporte enviados pelos restaurantes." />
      <label className="mt-5 flex w-fit cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          className="h-4 w-4 accent-brand-600"
          checked={showDone}
          onChange={(e) => setShowDone(e.target.checked)}
        />
        Mostrar finalizados
      </label>
      {mutation.isError ? (
        <p className="mt-3 text-red-700 dark:text-red-300" role="alert">
          {errorMessage(mutation.error, 'Não foi possível mudar a situação.')}
        </p>
      ) : null}

      {tickets.length === 0 ? (
        <p className="mt-8 text-slate-600 dark:text-slate-400">Nenhum chamado aberto.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {tickets.map((t) => {
            const phone = parsePhone(t.contact_whatsapp)
            return (
              <li key={t.id} className="grid gap-4 py-5 sm:grid-cols-[minmax(0,1fr)_11rem]">
                <div className="min-w-0">
                  <Link
                    to={`/admin/restaurantes/${t.restaurant_id}`}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {t.restaurant_name ?? 'Restaurante'}
                  </Link>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {t.request_type === 'plan' ? 'Pedido de plano' : 'Suporte'}, {formatDateTime(t.created_at)}
                  </p>
                  <p className="mt-2 whitespace-pre-line break-words">{t.message}</p>
                  {phone ? (
                    <a
                      href={whatsappUrl(phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block font-semibold text-brand-600 underline underline-offset-4 dark:text-brand-300"
                    >
                      Responder no WhatsApp {formatPhone(phone)}
                    </a>
                  ) : (
                    <p className="mt-2">Contato informado: {t.contact_whatsapp}</p>
                  )}
                </div>
                <Select
                  id={`status-${t.id}`}
                  label="Situação"
                  value={t.status}
                  disabled={mutation.isPending && mutation.variables.id === t.id}
                  onChange={(e) =>
                    mutation.mutate({ id: t.id, status: e.target.value as SupportNotificationStatus })
                  }
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
