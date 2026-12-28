import { Input } from '@/components/ui/Input'
import { PageHeader } from '@/components/ui/PageHeader'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { Select } from '@/components/ui/Select'
import { fetchAdminRestaurants } from '@/services/admin'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { planSituation, SITUATION_CLASS } from './planStatus'

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'ok', label: 'Pago em dia' },
  { id: 'expiring', label: 'Vencendo' },
  { id: 'expired', label: 'Vencido, pausado ou cancelado' },
  { id: 'courtesy', label: 'Sem vencimento' },
  { id: 'free', label: 'Free' },
]

export function AdminRestaurantsPage() {
  const query = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />

  const term = search.trim().toLowerCase()
  const rows = query.data
    .map((r) => ({ r, situation: planSituation(r) }))
    .filter(
      ({ r, situation }) =>
        (filter === 'all' || situation.id === filter) &&
        [r.name, r.slug, r.owner_email].some((v) => v.toLowerCase().includes(term)),
    )

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Restaurantes" description="Abra um restaurante para mudar o plano ou o dono." />
      <div className="mt-6 grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Input
          label="Buscar"
          name="search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Nome, link ou email do dono"
        />
        <Select label="Situação" name="filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </Select>
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 text-slate-600 dark:text-slate-400">
          {query.data.length === 0 ? 'Nenhum restaurante cadastrado ainda.' : 'Nenhum restaurante com esse filtro.'}
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
          {rows.map(({ r, situation }) => (
            <li key={r.id}>
              <Link
                to={`/admin/restaurantes/${r.id}`}
                className="grid gap-x-4 gap-y-1 px-5 py-4 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:grid-cols-[minmax(0,1fr)_auto] dark:hover:bg-slate-800/60"
              >
                <span className="truncate font-semibold">{r.name}</span>
                <span className={`font-medium sm:text-right ${SITUATION_CLASS[situation.id]}`}>
                  {situation.text}
                </span>
                <span className="truncate text-sm text-slate-600 dark:text-slate-400">{r.owner_email}</span>
                <span className="text-sm text-slate-600 sm:text-right dark:text-slate-400">
                  {r.products_count} {r.products_count === 1 ? 'prato' : 'pratos'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
