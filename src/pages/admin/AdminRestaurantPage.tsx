import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { PageHeader } from '@/components/ui/PageHeader'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { Select } from '@/components/ui/Select'
import { GRACE_DAYS } from '@/config/planLimits'
import { PLAN_MARKETING, PLAN_ORDER } from '@/data/plans'
import { fetchAdminRestaurants, fetchAuditLogs, setRestaurantPlan, transferRestaurant } from '@/services/admin'
import type { AdminAuditLog, AdminRestaurant, Plan, SubscriptionStatus } from '@/types/database'
import { addMonths, endOfDayIso, formatDate, formatDateTime, toDateInput } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { whatsappUrl } from '@/utils/phone'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { planSituation, SITUATION_CLASS } from './planStatus'

const STATUS_OPTIONS: { id: SubscriptionStatus; label: string; hint: string }[] = [
  { id: 'active', label: 'Pago', hint: `Vale até o vencimento, mais ${GRACE_DAYS} dias de tolerância.` },
  { id: 'trialing', label: 'Em teste', hint: 'Igual ao pago, mas não entra na receita.' },
  { id: 'manual', label: 'Cortesia', hint: 'Sem data de vencimento.' },
  { id: 'paused', label: 'Pausado', hint: 'Fica com os limites do Free até você reativar.' },
  { id: 'canceled', label: 'Cancelado', hint: 'Vale até a data já paga e depois volta ao Free.' },
]
const statusLabel = (s: SubscriptionStatus) => STATUS_OPTIONS.find((o) => o.id === s)?.label ?? s

export function AdminRestaurantPage() {
  const { id } = useParams<{ id: string }>()
  const query = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />
  const restaurant = query.data.find((r) => r.id === id)

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/admin/restaurantes"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Restaurantes
      </Link>
      {restaurant ? <RestaurantDetail restaurant={restaurant} /> : <p>Restaurante não encontrado.</p>}
    </div>
  )
}

function RestaurantDetail({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const situation = planSituation(r)
  const auditQuery = useQuery({
    queryKey: ['admin-audit', r.id],
    queryFn: () => fetchAuditLogs(r.id),
  })

  return (
    <>
      <PageHeader
        title={r.name}
        description={<span className={`font-medium ${SITUATION_CLASS[situation.id]}`}>{situation.text}</span>}
        actions={
          <>
            {r.whatsapp ? (
              <a href={whatsappUrl(r.whatsapp)} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
                WhatsApp
              </a>
            ) : null}
            <a href={`/m/${r.slug}`} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              Ver cardápio
            </a>
          </>
        }
      />
      <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {[
          ['Dono', r.owner_is_admin ? `${r.owner_email} (administrador)` : r.owner_email],
          ['Link', `/m/${r.slug}`],
          ['Cadastrado em', formatDate(r.created_at)],
          ['Uso', `${r.menus_count} cardápio(s), ${r.categories_count} categoria(s), ${r.products_count} prato(s)`],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-slate-600 dark:text-slate-400">{label}</dt>
            <dd className="break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <PlanForm key={`${r.plan}-${r.subscription_status}-${r.current_period_end}`} restaurant={r} />
      <TransferForm restaurant={r} />

      <h2 className="mt-10 text-xl font-bold">Histórico</h2>
      {auditQuery.isError ? <PageError error={auditQuery.error} /> : null}
      {auditQuery.data?.length === 0 ? (
        <p className="mt-2 text-slate-600 dark:text-slate-400">Nenhuma mudança registrada.</p>
      ) : null}
      <ul className="mt-3 space-y-3">
        {auditQuery.data?.map((log) => (
          <li key={log.id}>
            <p>{auditText(log)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {formatDateTime(log.created_at)}
              {log.note ? `. ${log.note}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

function auditText(log: AdminAuditLog): string {
  if (log.action === 'transfer') return 'Restaurante transferido para outra conta'
  const describe = (plan: Plan | null, status: SubscriptionStatus | null) =>
    !plan ? 'sem registro' : plan === 'free' ? 'Free' : `${PLAN_MARKETING[plan].name} (${statusLabel(status ?? 'manual').toLowerCase()})`
  const until = log.new_period_end ? `, até ${formatDate(log.new_period_end)}` : ''
  return `De ${describe(log.old_plan, log.old_status)} para ${describe(log.new_plan, log.new_status)}${until}`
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
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-restaurants'] }),
        qc.invalidateQueries({ queryKey: ['admin-audit', r.id] }),
      ]),
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.mutate()
  }

  /** Renova a partir do vencimento; se já passou, a partir de hoje. */
  function addMonth() {
    const today = new Date()
    const current = r.current_period_end ? new Date(r.current_period_end) : today
    setUntil(toDateInput(addMonths(current > today ? current : today, 1)))
  }

  return (
    <Card className="mt-8">
      <h2 className="text-xl font-bold">Plano</h2>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Select label="Plano" name="plan" value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>
          {PLAN_ORDER.map((p) => (
            <option key={p} value={p}>
              {PLAN_MARKETING[p].name}
            </option>
          ))}
        </Select>
        {paid ? (
          <Select
            label="Situação"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
            hint={STATUS_OPTIONS.find((o) => o.id === status)?.hint}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        ) : null}
        {hasDate ? (
          <div className="flex items-end gap-2">
            <Input
              label="Vence em"
              name="until"
              type="date"
              required
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
            <Button variant="secondary" className="shrink-0" onClick={addMonth}>
              + 1 mês
            </Button>
          </div>
        ) : null}
        <Input
          label="Anotação (opcional)"
          name="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex.: Pix recebido em 10/03"
        />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={mutation.isPending}>
            Salvar plano
          </Button>
          {mutation.isError ? (
            <p className="text-red-700 dark:text-red-300" role="alert">
              {errorMessage(mutation.error, 'Não foi possível salvar.')}
            </p>
          ) : null}
        </div>
      </form>
    </Card>
  )
}

function TransferForm({ restaurant: r }: { restaurant: AdminRestaurant }) {
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const mutation = useMutation({
    mutationFn: () => transferRestaurant(r.id, email),
    onSuccess: () => {
      setEmail('')
      return Promise.all([
        qc.invalidateQueries({ queryKey: ['admin-restaurants'] }),
        qc.invalidateQueries({ queryKey: ['admin-audit', r.id] }),
      ])
    },
  })

  return (
    <Card className="mt-6">
      <h2 className="text-xl font-bold">Mudar o dono</h2>
      <p className="mt-1 text-slate-600 dark:text-slate-400">
        O cardápio, as fotos, o link e o plano vão junto. A outra conta precisa existir e não ter restaurante.
      </p>
      <form
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          if (confirm(`Transferir "${r.name}" para ${email.trim()}? ${r.owner_email} perde o acesso.`)) {
            mutation.mutate()
          }
        }}
      >
        <Input
          label="Email da outra conta"
          name="transfer-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" variant="secondary" className="shrink-0" loading={mutation.isPending}>
          Transferir
        </Button>
      </form>
      {mutation.isError ? (
        <p className="mt-3 text-red-700 dark:text-red-300" role="alert">
          {errorMessage(mutation.error, 'Não foi possível transferir.')}
        </p>
      ) : null}
      {mutation.isSuccess ? (
        <p className="mt-3 text-emerald-700 dark:text-emerald-300" role="status">
          Restaurante transferido.
        </p>
      ) : null}
    </Card>
  )
}
