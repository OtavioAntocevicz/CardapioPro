import { PageError, PageLoading } from '@/components/ui/PageState'
import { Button } from '@/components/ui/Button'
import { deleteUnusedPhotos, fetchAdminSpace } from '@/services/admin'
import { formatBytes } from '@/utils/format'
import { showToast } from '@/store/toastStore'
import { errorMessage } from '@/utils/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SpaceMeters } from './SpaceMeters'

const TABLES: Record<string, string> = {
  restaurants: 'Restaurantes',
  menus: 'Cardápios',
  categories: 'Categorias',
  products: 'Pratos',
  support_notifications: 'Chamados',
  menu_visits: 'Acessos aos cardápios',
  restaurant_notes: 'Anotações',
  client_errors: 'Erros do site',
  admin_audit_logs: 'Histórico de planos',
  platform_admins: 'Administradores',
}

const photos = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'arquivo' : 'arquivos'}`

export function AdminSpacePage() {
  const { data, error, refetch } = useQuery({ queryKey: ['admin-space'], queryFn: fetchAdminSpace })

  if (error) return <PageError error={error} onRetry={() => void refetch()} />
  if (!data) return <PageLoading />

  const ours = data.tables.reduce((sum, t) => sum + t.bytes, 0)

  return (
    <div className="bento">
      <section className="card">
        <div className="mb-6 flex items-center gap-2.5">
          <Link to="/admin" className="icon-btn shrink-0" aria-label="Voltar ao resumo">
            <ChevronLeft size={22} aria-hidden />
          </Link>
          <h1 className="text-[34px]">Espaço usado</h1>
        </div>
        <SpaceMeters space={data} />
        <p className="mt-6 border-t border-line pt-4 text-muted">
          Limites do plano grátis do Supabase. O tráfego, de 5 GB por mês, só aparece no painel de lá.
        </p>
      </section>

      <section className="card [--c:7]">
        <h2>Fotos por restaurante</h2>
        {data.restaurants.length === 0 ? <p className="mt-2.5 text-muted">Nenhuma foto enviada ainda.</p> : null}
        <ul className="mt-2">
          {data.restaurants.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 py-1">
              <Link
                to={`/admin/restaurantes/${r.id}`}
                className="text-link inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere]"
              >
                {r.name}
              </Link>
              <span className="shrink-0 text-right tabular-nums">
                <strong className="block">{formatBytes(r.bytes)}</strong>
                <span className="text-muted">{photos(r.files)}</span>
              </span>
            </li>
          ))}
        </ul>
        {data.unused_count > 0 ? <UnusedPhotos count={data.unused_count} bytes={data.unused_bytes} /> : null}
      </section>

      <section className="card [--c:5]">
        <h2>O que ocupa o banco</h2>
        <dl className="mt-3">
          {[
            ...data.tables.map((t) => ({ label: TABLES[t.name] ?? t.name, bytes: t.bytes })),
            { label: 'Supabase (login, sistema e registros)', bytes: Math.max(0, data.database_bytes - ours) },
          ].map((t) => (
            <div key={t.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt>{t.label}</dt>
              <dd className="shrink-0 font-bold tabular-nums">{formatBytes(t.bytes)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

function UnusedPhotos({ count, bytes }: { count: number; bytes: number }) {
  const qc = useQueryClient()
  const mutation = useMutation({
    mutationFn: deleteUnusedPhotos,
    onSuccess: (removed) => {
      showToast(`${photos(removed)} de foto ${removed === 1 ? 'apagado' : 'apagados'}`)
      return qc.invalidateQueries({ queryKey: ['admin-space'] })
    },
  })

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p className="max-w-[44ch] text-muted">
        Sem uso: {photos(count)}, {formatBytes(bytes)}. São fotos que nenhum prato, logo ou capa usa mais.
      </p>
      <Button variant="quiet" loading={mutation.isPending} onClick={() => mutation.mutate()}>
        Apagar sem uso
      </Button>
      {mutation.isError ? (
        <p className="field-error w-full" role="alert">
          {errorMessage(mutation.error, 'Não deu para apagar. Tente de novo.')}
        </p>
      ) : null}
    </div>
  )
}
