import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Input } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { PLAN_MARKETING, PLAN_ORDER } from '@/data/plans'
import { fetchAdminAccounts, fetchAdminRestaurants, fetchAuditLogs, setRestaurantPlan, transferRestaurant } from '@/services/admin'
import { showToast } from '@/store/toastStore'
import type { AdminRestaurant, Plan, SubscriptionStatus } from '@/types/database'
import { addMonths, endOfDayIso, formatDate, formatDateTime, toDateInput } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { formatPhone } from '@/utils/phone'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, MessageCircle } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { NotesCard } from './NotesCard'
import { ownerChat } from './ownerContact'
import { auditText, planSituation, SITUATION_TAG, STATUS_OPTIONS } from './planStatus'

export function AdminRestaurantPage() {
  const { id } = useParams<{ id: string }>()
  const query = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />
  const restaurant = query.data.find((r) => r.id === id)

  if (!restaurant) {
    return (
      <section className="card">
        <h1>Restaurante não encontrado</h1>
        <Link to="/admin/restaurantes" className={buttonClass('quiet', 'mt-5')}>
          Ver todos
        </Link>
      </section>
    )
  }
  return <RestaurantDetail restaurant={restaurant} />
}

function RestaurantDetail({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const situation = planSituation(r)
  const chat = ownerChat(r)
  const auditQuery = useQuery({
    queryKey: ['admin-audit', r.id],
    queryFn: () => fetchAuditLogs(r.id),
  })

  return (
    <div className="bento">
      <header className="card flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link to="/admin/restaurantes" className="icon-btn shrink-0" aria-label="Voltar aos restaurantes">
            <ChevronLeft size={22} aria-hidden />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[34px] [overflow-wrap:anywhere]">{r.name}</h1>
            <p className="text-muted [overflow-wrap:anywhere]">
              Desde {formatDate(r.created_at)}. Acessos ao cardápio: {r.visits_today.toLocaleString('pt-BR')} hoje,{' '}
              {r.visits_30_days.toLocaleString('pt-BR')} em 30 dias.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`tag ${SITUATION_TAG[situation.id]}`}>{situation.text}</span>
          <a href={`/m/${r.slug}`} target="_blank" rel="noreferrer" className={buttonClass('quiet')}>
            Ver cardápio
          </a>
          {chat ? (
            <a href={chat.url} target="_blank" rel="noreferrer" className={buttonClass()}>
              <MessageCircle size={19} aria-hidden />
              {chat.label}
            </a>
          ) : null}
        </div>
      </header>

      <OwnerCard restaurant={r} />

      <NotesCard restaurantId={r.id} />

      <PlanForm key={`${r.plan}-${r.subscription_status}-${r.current_period_end}`} restaurant={r} />

      <section className="card [--c:5]">
        <h2>Histórico</h2>
        {auditQuery.isError ? (
          <PageError error={auditQuery.error} onRetry={() => void auditQuery.refetch()} />
        ) : null}
        {auditQuery.data?.length === 0 ? <p className="mt-2.5 text-muted">Nenhuma mudança registrada.</p> : null}
        <ul className="mt-2">
          {auditQuery.data?.map((log) => (
            <li key={log.id} className="py-2.5">
              <strong className="block">{auditText(log)}</strong>
              <span className="text-muted tabular-nums">
                {formatDateTime(log.created_at)}
                {log.note ? `. ${log.note}` : ''}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-line pt-4 text-muted">
          Tem {r.menus_count} {r.menus_count === 1 ? 'cardápio' : 'cardápios'},{' '}
          {r.categories_count} {r.categories_count === 1 ? 'categoria' : 'categorias'} e {r.products_count}{' '}
          {r.products_count === 1 ? 'prato' : 'pratos'}.
        </p>
      </section>

      <TransferForm restaurant={r} />
    </div>
  )
}

function OwnerCard({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const query = useQuery({ queryKey: ['admin-accounts'], queryFn: fetchAdminAccounts })
  const owner = query.data?.find((a) => a.restaurants.some((x) => x.id === r.id))
  const contact = owner?.restaurants.find((x) => x.id === r.id)

  const rows: [string, ReactNode][] = [
    [
      'Email',
      <a href={`mailto:${r.owner_email}`} className="text-link inline-flex min-h-11 items-center">
        {r.owner_email}
      </a>,
    ],
  ]
  if (owner && contact) {
    rows.push(
      ['WhatsApp do dono', owner.contact ? formatPhone(owner.contact) : 'Não informado'],
      ['WhatsApp do restaurante', contact.whatsapp ? formatPhone(contact.whatsapp) : 'Não informado'],
      ['Telefone', contact.phone ? formatPhone(contact.phone) : 'Não informado'],
      ['Endereço', contact.address || 'Não informado'],
      ['Conta criada em', formatDate(owner.created_at)],
      ['Último acesso ao painel', owner.last_seen_at ? formatDateTime(owner.last_seen_at) : 'Nunca entrou'],
    )
  }

  return (
    <section className="card">
      <h2 className="flex flex-wrap items-center gap-2.5">
        Dono
        {r.owner_is_admin ? <span className="tag">Administrador</span> : null}
        {owner && !owner.email_confirmed ? <span className="tag">Email não confirmado</span> : null}
      </h2>
      <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted">{label}</dt>
            <dd className="flex min-h-11 items-center font-bold tabular-nums [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      {query.isError ? <PageError error={query.error} onRetry={() => void query.refetch()} /> : null}
    </section>
  )
}

function PlanForm({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const qc = useQueryClient()
  const [plan, setPlan] = useState<Plan>(r.plan)
  const [status, setStatus] = useState<SubscriptionStatus>(r.plan === 'free' ? 'active' : r.subscription_status)
  const [until, setUntil] = useState(() =>
    toDateInput(r.current_period_end ? new Date(r.current_period_end) : addMonths(new Date(), 1)),
  )
  const [note, setNote] = useState('')
  const paid = plan !== 'free'
  const hasDate = paid && status !== 'manual' && status !== 'paused'

  const mutation = useMutation({
    mutationFn: () =>
      setRestaurantPlan({
        restaurantId: r.id,
        plan,
        status: paid ? status : 'manual',
        // Pausar guarda a data que já existia para quando reativar.
        periodEnd: hasDate ? endOfDayIso(until) : status === 'paused' ? r.current_period_end : null,
        note,
      }),
    onSuccess: () => {
      showToast('Plano salvo')
      return Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-restaurants'] }),
        qc.invalidateQueries({ queryKey: ['admin-audit'] }),
      ])
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.mutate()
  }

  /** Renova a partir do vencimento; se já passou, a partir de hoje. */
  function addMonth(months: number) {
    const today = new Date()
    const current = r.current_period_end ? new Date(r.current_period_end) : today
    setUntil(toDateInput(addMonths(current > today ? current : today, months)))
  }

  return (
    <section className="card [--c:7]">
      <h2>Plano</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-[18px]">
        <Segmented
          label="Plano"
          options={PLAN_ORDER.map((id) => ({ id, label: PLAN_MARKETING[id].name }))}
          value={plan}
          onChange={setPlan}
        />
        {paid ? (
          <div>
            <Segmented label="Situação" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
            <p className="field-hint">{STATUS_OPTIONS.find((o) => o.id === status)?.hint}</p>
          </div>
        ) : null}
        {hasDate ? (
          <div className="grid gap-2">
            <Input
              label="Vence em"
              type="date"
              required
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {[1, 3, 12].map((months) => (
                <Button key={months} variant="quiet" onClick={() => addMonth(months)}>
                  Mais {months} {months === 1 ? 'mês' : 'meses'}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        <Input
          label="Anotação, se quiser"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex.: Pix recebido em 30/12"
        />
        {mutation.isError ? (
          <p className="field-error mt-0" role="alert">
            {errorMessage(mutation.error, 'Não deu para salvar. Tente de novo.')}
          </p>
        ) : null}
        <Button type="submit" size="xl" className="justify-self-start" loading={mutation.isPending}>
          Salvar plano
        </Button>
      </form>
    </section>
  )
}

function TransferForm({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [confirming, setConfirming] = useState(false)
  const mutation = useMutation({
    mutationFn: () => transferRestaurant(r.id, email.trim()),
    onSuccess: () => {
      setEmail('')
      showToast('Restaurante transferido')
      return Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-accounts'] }),
        qc.invalidateQueries({ queryKey: ['admin-restaurants'] }),
        qc.invalidateQueries({ queryKey: ['admin-audit'] }),
      ])
    },
    onSettled: () => setConfirming(false),
  })

  return (
    <section className="card">
      <h2>Mudar o dono</h2>
      <p className="mb-4 mt-1.5 max-w-[70ch] text-muted">
        Cardápio, fotos, link e plano vão junto. A outra conta precisa existir e não ter restaurante.
      </p>
      {confirming ? (
        <div className="rounded-3xl bg-paper p-5">
          <p className="mb-4 [overflow-wrap:anywhere]">
            <strong>
              Transferir {r.name} para {email.trim()}?
            </strong>{' '}
            {r.owner_email} perde o acesso.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="light" onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
            <Button loading={mutation.isPending} onClick={() => mutation.mutate()}>
              Transferir
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            setConfirming(true)
          }}
        >
          <Input
            label="Email da outra conta"
            type="email"
            required
            placeholder="dono@restaurante.com.br"
            fieldClassName="min-w-0 flex-[1_1_280px]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" variant="quiet" className="min-h-[52px]">
            Transferir
          </Button>
        </form>
      )}
      {mutation.isError ? (
        <p className="field-error" role="alert">
          {errorMessage(mutation.error, 'Não deu para transferir. Tente de novo.')}
        </p>
      ) : null}
    </section>
  )
}
