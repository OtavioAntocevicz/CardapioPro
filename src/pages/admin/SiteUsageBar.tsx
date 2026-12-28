import { fetchSiteUsage } from '@/services/admin'
import { errorMessage } from '@/utils/errors'
import { useQuery } from '@tanstack/react-query'

const WARN_AT = 70

const count = (n: number) => n.toLocaleString('pt-BR')

export function SiteUsageBar() {
  const { data, error } = useQuery({
    queryKey: ['site-usage'],
    queryFn: fetchSiteUsage,
    refetchInterval: 60_000,
  })

  if (error) {
    return (
      <p className="mt-6 text-sm text-red-700 dark:text-red-300" role="alert">
        Não foi possível ler o uso do site. {errorMessage(error, 'Atualize a página.')}
      </p>
    )
  }
  if (!data) return null

  const percent = Math.min(100, (data.today / data.limit) * 100)
  const label = percent > 0 && percent < 1 ? 'menos de 1%' : `${Math.floor(percent)}%`
  const near = Math.max(data.today, data.recentPeak) >= (data.limit * WARN_AT) / 100

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-bold" id="site-usage">
          Acessos aos cardápios hoje
        </h2>
        <p className="tabular-nums">
          {count(data.today)} de {count(data.limit)} ({label})
        </p>
      </div>
      <div
        role="progressbar"
        aria-labelledby="site-usage"
        aria-valuenow={Math.floor(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      >
        <div
          className={`h-full rounded-full ${percent >= 90 ? 'bg-red-600' : percent >= WARN_AT ? 'bg-amber-500' : 'bg-brand-600'}`}
          style={{ width: `${percent}%`, minWidth: data.today > 0 ? '0.75rem' : 0 }}
        />
      </div>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
        Limite grátis da Cloudflare, zera às 21h de Brasília. Maior dia recente: {count(data.recentPeak)}.
      </p>
      {near && (
        <p className="mt-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
          Perto do limite. Se ele estourar, os cardápios param de abrir até zerar. O plano pago da Cloudflare
          custa US$ 5 por mês.
        </p>
      )}
    </section>
  )
}
