import { Segmented } from '@/components/ui/Segmented'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { fetchAdminRestaurants } from '@/services/admin'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatDate } from '@/utils/date'
import { isStopped, STOPPED_DAYS } from './ownerContact'
import { planSituation, SITUATION_TAG } from './planStatus'

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'ok', label: 'Em dia' },
  { id: 'expiring', label: 'Vencendo' },
  { id: 'expired', label: 'Vencido' },
  { id: 'courtesy', label: 'Sem vencimento' },
  { id: 'free', label: 'Free' },
  { id: 'parados', label: 'Clientes parados' },
]

export function AdminRestaurantsPage() {
  const query = useQuery({ queryKey: ['admin-restaurants'], queryFn: fetchAdminRestaurants })
  const [search, setSearch] = useState('')
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.id === params.get('ver'))?.id ?? 'all'

  if (query.isError) return <PageError error={query.error} />
  if (!query.data) return <PageLoading />

  const term = search.trim().toLowerCase()
  const rows = query.data
    .map((r) => ({ r, situation: planSituation(r) }))
    .filter(
      ({ r, situation }) =>
        (filter === 'all' || (filter === 'parados' ? isStopped(r) : situation.id === filter)) &&
        [r.name, r.slug, r.owner_email].some((v) => v.toLowerCase().includes(term)),
    )

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Restaurantes</h1>
        <Segmented label="Situação" options={FILTERS}
          value={filter}
          onChange={(id) => setParams(id === 'all' ? {} : { ver: id }, { replace: true })}
        />
      </div>
      <div className="searchbar mb-5 mt-5">
        <Search size={22} strokeWidth={2.4} aria-hidden />
        <input
          type="search"
          aria-label="Buscar restaurante"
          placeholder="Nome, link ou email do dono"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {filter === 'parados' ? (
        <p className="mb-4 text-muted">O dono não abre o painel há {STOPPED_DAYS} dias ou mais.</p>
      ) : null}
      {rows.length === 0 ? (
        <p className="py-4 text-muted">
          {query.data.length === 0 ? 'Nenhum restaurante cadastrado ainda.' : 'Nenhum restaurante com esse filtro.'}
        </p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col" className="max-md:hidden">
                Dono
              </th>
              <th scope="col" className="max-md:hidden">
                Pratos
              </th>
              <th scope="col" className="max-md:hidden">
                Última entrada
              </th>
              <th scope="col" className="max-md:hidden">
                Acessos em 30 dias
              </th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, situation }) => (
              <tr key={r.id}>
                <th scope="row">
                  <Link to={`/admin/restaurantes/${r.id}`} className="text-link inline-flex min-h-11 items-center">
                    {r.name}
                  </Link>
                  <span className="block font-medium text-muted [overflow-wrap:anywhere] md:hidden">
                    {r.owner_email}
                    <br />
                    {r.visits_30_days.toLocaleString('pt-BR')} acessos em 30 dias
                  </span>
                </th>
                <td className="[overflow-wrap:anywhere] max-md:hidden">{r.owner_email}</td>
                <td className="tabular-nums max-md:hidden">{r.products_count}</td>
                <td className="tabular-nums max-md:hidden">{r.last_seen_at ? formatDate(r.last_seen_at) : 'Nunca'}</td>
                <td className="tabular-nums max-md:hidden">{r.visits_30_days.toLocaleString('pt-BR')}</td>
                <td>
                  <span className={`tag ${SITUATION_TAG[situation.id]}`}>{situation.text}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
