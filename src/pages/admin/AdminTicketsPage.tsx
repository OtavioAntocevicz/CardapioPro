import { buttonClass } from '@/components/ui/buttonClass'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { Segmented } from '@/components/ui/Segmented'
import { TICKET_STATUS } from '@/data/tickets'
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

const STEPS = (Object.keys(TICKET_STATUS) as SupportNotificationStatus[]).map((id) => ({
  id,
  label: TICKET_STATUS[id].label,
}))

export function AdminTicketsPage() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: ['admin-tickets'], queryFn: fetchSupportNotificationsAdmin })
  const [filter, setFilter] = useState<'open' | 'all'>('open')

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
  const tickets = query.data.filter((t) => filter === 'all' || t.status !== 'done')

  return (
    <div className="bento">
      <header className="card flex flex-wrap items-center justify-between gap-3">
        <h1>Chamados</h1>
        <Segmented
          label="Situação"
          options={[
            { id: 'open', label: 'Abertos' },
            { id: 'all', label: 'Todos' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </header>
      {mutation.isError ? (
        <p className="card text-danger" role="alert">
          {errorMessage(mutation.error, 'Não deu para mudar a situação. Tente de novo.')}
        </p>
      ) : null}
      {tickets.length === 0 ? (
        <p className="card text-muted">{filter === 'open' ? 'Nenhum chamado aberto.' : 'Nenhum chamado ainda.'}</p>
      ) : null}
      {tickets.map((t) => {
        const phone = parsePhone(t.contact_whatsapp)
        return (
          <section key={t.id} className="card flex flex-col justify-between gap-[18px] [--c:6]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>
                  <Link to={`/admin/restaurantes/${t.restaurant_id}`} className="text-link inline-flex min-h-11 items-center">
                    {t.restaurant_name ?? 'Restaurante'}
                  </Link>
                </h2>
                <span className="tag">{t.request_type === 'plan' ? 'Plano' : 'Suporte'}</span>
              </div>
              <p className="mb-1.5 mt-3 whitespace-pre-line text-lg [overflow-wrap:anywhere]">{t.message}</p>
              <p className="text-muted tabular-nums">
                {phone ? formatPhone(phone) : t.contact_whatsapp}, {formatDateTime(t.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segmented
                label={`Andamento de ${t.restaurant_name ?? 'chamado'}`}
                options={STEPS}
                value={t.status}
                onChange={(status) => mutation.mutate({ id: t.id, status })}
              />
              {phone ? (
                <a href={whatsappUrl(phone)} target="_blank" rel="noreferrer" className={buttonClass()}>
                  Responder
                </a>
              ) : null}
            </div>
          </section>
        )
      })}
    </div>
  )
}
