import { WARN_AT_PERCENT } from '@/config/freeLimits'
import { fetchSiteUsage } from '@/services/admin'
import { errorMessage } from '@/utils/errors'
import { useQuery } from '@tanstack/react-query'

const DOTS = 40

const count = (n: number) => n.toLocaleString('pt-BR')

export function SiteUsageBar() {
  const { data, error } = useQuery({
    queryKey: ['site-usage'],
    queryFn: fetchSiteUsage,
    refetchInterval: 60_000,
  })

  if (error) {
    return (
      <section className="card card-ink [--c:6]" role="alert">
        <h2>Acessos aos cardápios hoje</h2>
        <p className="mt-3">Não deu para ler o uso do site. {errorMessage(error, 'Atualize a página.')}</p>
      </section>
    )
  }
  if (!data) {
    return (
      <section className="card card-ink [--c:6]">
        <h2>Acessos aos cardápios hoje</h2>
        <p className="mt-3">{data === null ? 'O contador só funciona no endereço da Cloudflare.' : 'Carregando.'}</p>
      </section>
    )
  }

  const percent = Math.min(100, (data.today / data.limit) * 100)
  const near = Math.max(data.today, data.recentPeak) >= (data.limit * WARN_AT_PERCENT) / 100

  return (
    <section className="card card-ink flex flex-col justify-between gap-[18px] [--c:6]">
      <h2 id="site-usage">Acessos aos cardápios hoje</h2>
      <p className="big text-[clamp(40px,5vw,58px)] tabular-nums">
        {count(data.today)} <small>de {count(data.limit)} grátis</small>
      </p>
      <div
        role="progressbar"
        aria-labelledby="site-usage"
        aria-valuenow={Math.floor(percent)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="grid grid-cols-20 gap-1.5"
      >
        {Array.from({ length: DOTS }, (_, i) => (
          <i
            key={i}
            className={`aspect-square rounded-full ${percent > (i * 100) / DOTS ? 'bg-flame' : 'bg-white/20'}`}
          />
        ))}
      </div>
      <p className="text-[15px]">Zera às 21h de Brasília. Maior dia recente: {count(data.recentPeak)}.</p>
      {near ? (
        <p className="font-semibold text-peach">
          Perto do limite. Se ele estourar, os cardápios param de abrir até zerar. O plano pago da Cloudflare custa US$ 5
          por mês.
        </p>
      ) : null}
    </section>
  )
}
