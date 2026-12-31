import { buttonClass } from '@/components/ui/buttonClass'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { PRO_MONTHLY_PRICE } from '@/data/plans'
import { fetchAdminOverview, fetchAdminRestaurants, fetchRecentPlanChanges } from '@/services/admin'
import { formatDate } from '@/utils/date'
import { formatPrice } from '@/utils/format'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { SiteUsageBar } from './SiteUsageBar'
import { auditText, isPaying, planSituation } from './planStatus'

export function AdminOverviewPage() {
  const overviewQuery = useQuery({ queryKey: ['admin-overview'], queryFn: fetchAdminOverview })
  const restaurantsQuery = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })
  const changesQuery = useQuery({ queryKey: ['admin-audit', 'recent'], queryFn: fetchRecentPlanChanges })

  if (overviewQuery.isError || restaurantsQuery.isError) {
    return <PageError error={overviewQuery.error ?? restaurantsQuery.error} />
  }
  if (!overviewQuery.data || !restaurantsQuery.data) return <PageLoading />

  const overview = overviewQuery.data
  const restaurants = restaurantsQuery.data
  const paying = restaurants.filter(isPaying).length

  const todo = [
    ...restaurants
      .filter((r) => r.owner_is_admin)
      .map((r) => ({
        to: `/admin/restaurantes/${r.id}`,
        title: r.name,
        text: 'Está em uma conta de administrador. Transfira para a conta do dono.',
      })),
    ...restaurants
      .map((r) => ({ r, s: planSituation(r) }))
      .filter(
        ({ r, s }) =>
          (s.id === 'expired' || s.id === 'expiring') &&
          r.subscription_status !== 'paused' &&
          r.subscription_status !== 'canceled',
      )
      .map(({ r, s }) => ({ to: `/admin/restaurantes/${r.id}`, title: r.name, text: s.text })),
    ...(overview.open_tickets > 0
      ? [{ to: '/admin/chamados', title: 'Chamados', text: `${overview.open_tickets} sem resposta final` }]
      : []),
    ...(overview.recent_errors > 0
      ? [{ to: '/admin/erros', title: 'Erros do site', text: `${overview.recent_errors} nos últimos 7 dias` }]
      : []),
  ]

  const numbers = [
    { label: 'Restaurantes', value: restaurants.length },
    { label: 'Pagando o Pro', value: paying },
    { label: 'Contas sem restaurante', value: overview.accounts_without_restaurant, to: '/admin/contas?ver=sem' },
  ]

  return (
    <div className="bento">
      <h1 className="sr-only">Resumo</h1>
      <section className="card card-flame flex flex-col justify-between gap-6 [--c:6]">
        <h2>Receita por mês</h2>
        <p className="whitespace-nowrap text-[clamp(48px,7.4vw,100px)] font-extrabold leading-[0.95] tracking-[-0.06em] tabular-nums">
          {formatPrice(paying * PRO_MONTHLY_PRICE)}
        </p>
      </section>
      <SiteUsageBar />

      {numbers.map((n) => (
        <section key={n.label} className="card [--c:4]">
          <h2>{n.label}</h2>
          <p className="big mt-5 tabular-nums">{n.value}</p>
          {n.to ? (
            <Link to={n.to} className="text-link mt-2 inline-flex min-h-11 items-center">
              Ver quais
            </Link>
          ) : null}
        </section>
      ))}

      <section className="card [--c:6]">
        <h2>Precisa de você</h2>
        {todo.length === 0 ? (
          <p className="mt-2.5 text-muted">Nada pendente. Planos em dia, sem chamados e sem erros.</p>
        ) : (
          <ul className="mt-2">
            {todo.map((t) => (
              <li key={`${t.to}-${t.text}`} className="flex items-center justify-between gap-4 py-2.5">
                <p className="min-w-0">
                  <strong className="block [overflow-wrap:anywhere]">{t.title}</strong>
                  <span className="text-muted">{t.text}</span>
                </p>
                <Link to={t.to} className={buttonClass('quiet', 'shrink-0')} aria-label={`Abrir ${t.title}`}>
                  Abrir
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card [--c:6]">
        <h2>Últimas mudanças de plano</h2>
        {changesQuery.isError ? (
          <PageError error={changesQuery.error} onRetry={() => void changesQuery.refetch()} />
        ) : null}
        {changesQuery.data?.length === 0 ? <p className="mt-2.5 text-muted">Nenhuma mudança registrada.</p> : null}
        <ul className="mt-2">
          {changesQuery.data?.map((log) => (
            <li key={log.id} className="flex items-start justify-between gap-4 py-2.5">
              <p className="min-w-0">
                <strong className="block [overflow-wrap:anywhere]">
                  {restaurants.find((r) => r.id === log.restaurant_id)?.name ?? 'Restaurante excluído'}
                </strong>
                <span className="text-muted">{auditText(log)}</span>
              </p>
              <span className="shrink-0 text-muted tabular-nums">{formatDate(log.created_at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
