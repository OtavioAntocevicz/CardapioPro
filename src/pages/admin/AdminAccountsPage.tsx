import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { fetchAdminAccounts } from '@/services/admin'
import type { AdminAccount } from '@/types/database'
import { formatDate } from '@/utils/date'
import { formatPhone, whatsappUrl } from '@/utils/phone'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AccountActions } from './AccountActions'

const FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'com', label: 'Com restaurante' },
  { id: 'sem', label: 'Sem restaurante' },
  { id: 'pendente', label: 'Email não confirmado' },
]

const MATCHES: Record<string, (a: AdminAccount) => boolean> = {
  com: (a) => a.restaurants.length > 0,
  // A conta de administrador não tem restaurante mesmo: não é cliente parado.
  sem: (a) => a.restaurants.length === 0 && !a.is_admin,
  pendente: (a) => !a.email_confirmed,
}

export function AdminAccountsPage() {
  const query = useQuery({ queryKey: ['admin-accounts'], queryFn: fetchAdminAccounts })
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const filter = FILTERS.find((f) => f.id === params.get('ver'))?.id ?? 'todas'

  if (query.isError) return <PageError error={query.error} onRetry={() => void query.refetch()} />
  if (!query.data) return <PageLoading />

  const term = search.trim().toLowerCase()
  const accounts = query.data.filter(
    (a) =>
      (MATCHES[filter]?.(a) ?? true) &&
      [a.email, ...a.restaurants.map((r) => r.name)].some((v) => v.toLowerCase().includes(term)),
  )

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Contas</h1>
        <Segmented
          label="Filtro"
          options={FILTERS}
          value={filter}
          onChange={(id) => setParams(id === 'todas' ? {} : { ver: id }, { replace: true })}
        />
      </div>
      <div className="searchbar mb-3 mt-5">
        <Search size={22} strokeWidth={2.4} aria-hidden />
        <input
          type="search"
          aria-label="Buscar conta"
          placeholder="Email ou restaurante"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {accounts.length === 0 ? <p className="py-4 text-muted">Nenhuma conta com esse filtro.</p> : null}
      <ul className="divide-y divide-line">
        {accounts.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4">
            <div className="min-w-0">
              <strong className="block [overflow-wrap:anywhere]">{a.email}</strong>
              <span className="text-muted tabular-nums">
                Cadastro em {formatDate(a.created_at)}.{' '}
                {a.last_seen_at ? `Último acesso em ${formatDate(a.last_seen_at)}.` : 'Nunca entrou.'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4">
              {a.is_admin ? <span className="tag">Administrador</span> : null}
              {a.email_confirmed ? null : <span className="tag">Email não confirmado</span>}
              {a.restaurants.map((r) => (
                <Link
                  key={r.id}
                  to={`/admin/restaurantes/${r.id}`}
                  className="text-link inline-flex min-h-11 items-center"
                >
                  {r.name}
                </Link>
              ))}
              {a.restaurants.length === 0 && !a.is_admin ? (
                <span className="text-muted">Sem restaurante</span>
              ) : null}
              {a.contact ? (
                <a
                  href={whatsappUrl(a.contact)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link inline-flex min-h-11 items-center tabular-nums"
                >
                  {formatPhone(a.contact)}
                </a>
              ) : null}
              {a.is_admin ? null : (
                <Button
                  variant="quiet"
                  aria-expanded={open === a.id}
                  aria-label={`Ações de ${a.email}`}
                  onClick={() => setOpen(open === a.id ? null : a.id)}
                >
                  Ações
                </Button>
              )}
            </div>
            {open === a.id ? <AccountActions account={a} /> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
