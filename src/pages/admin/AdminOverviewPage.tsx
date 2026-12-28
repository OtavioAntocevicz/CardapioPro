import { PageHeader } from '@/components/ui/PageHeader'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { PRO_MONTHLY_PRICE } from '@/data/plans'
import { fetchAdminOverview, fetchAdminRestaurants } from '@/services/admin'
import { formatPrice } from '@/utils/format'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { SiteUsageBar } from './SiteUsageBar'
import { isPaying, planSituation } from './planStatus'

export function AdminOverviewPage() {
  const overviewQuery = useQuery({ queryKey: ['admin-overview'], queryFn: fetchAdminOverview })
  const restaurantsQuery = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })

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
    { label: 'Receita por mês', value: formatPrice(paying * PRO_MONTHLY_PRICE) },
    { label: 'Contas sem restaurante', value: overview.accounts_without_restaurant },
  ]

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Resumo" />
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800">
        {numbers.map((n) => (
          <div key={n.label} className="flex flex-col-reverse justify-end bg-white p-5 dark:bg-slate-900">
            <dt className="mt-1 text-sm text-slate-600 dark:text-slate-400">{n.label}</dt>
            <dd className="font-display text-3xl font-extrabold tabular-nums">{n.value}</dd>
          </div>
        ))}
      </dl>

      <SiteUsageBar />

      <h2 className="mt-10 text-xl font-bold">Precisa de você</h2>
      {todo.length === 0 ? (
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Nada pendente: planos em dia, sem chamados abertos e sem erros nesta semana.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {todo.map((t) => (
            <li key={`${t.to}-${t.text}`}>
              <Link
                to={t.to}
                className="flex flex-col gap-0.5 py-3 hover:underline sm:flex-row sm:justify-between sm:gap-4"
              >
                <span className="font-semibold">{t.title}</span>
                <span className="text-slate-600 dark:text-slate-400">{t.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
