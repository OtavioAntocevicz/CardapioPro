import { PlansComparisonTable } from '@/components/plans/PlansComparisonTable'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { buttonClass } from '@/components/ui/buttonClass'
import { PLAN_MARKETING, PLAN_ORDER } from '@/data/plans'
import { Link } from 'react-router-dom'

const HIGHLIGHTED_PLAN = 'pro'

export function PlansPublicPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="tile-wall pb-32 text-white">
        <header className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-5">
          <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-mustard-400">
            <Logo onTile />
          </Link>
          <nav className="flex items-center gap-2" aria-label="Conta">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-mustard-400"
            >
              Entrar
            </Link>
            <ThemeToggle />
          </nav>
        </header>
        <div className="mx-auto max-w-5xl px-4 pt-8">
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">Planos</h1>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-brand-50">
            O Free publica um cardápio completo, com até 30 pratos. O Pro recebe pedidos pelo WhatsApp e
            acrescenta QR Code, visual próprio e espaço para 300 pratos.
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 pb-20">
        <ul className="-mt-20 grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
          {PLAN_ORDER.map((id) => {
            const m = PLAN_MARKETING[id]
            const highlighted = id === HIGHLIGHTED_PLAN
            return (
              <li
                key={id}
                className={`p-6 ${highlighted ? 'bg-mustard-400 text-brand-950' : 'text-slate-900 dark:text-white'}`}
              >
                <h2 className="text-2xl font-bold">{m.name}</h2>
                <p className="mt-1">{m.tagline}</p>
                <p className="mt-6 font-display text-4xl font-extrabold tracking-tight">{m.priceLabel}</p>
                <p className={`mt-2 text-sm ${highlighted ? '' : 'text-slate-600 dark:text-slate-400'}`}>
                  {m.priceNote}
                </p>
              </li>
            )
          })}
        </ul>

        <section className="mt-16" aria-labelledby="public-plans-table">
          <h2 id="public-plans-table" className="text-3xl font-bold tracking-tight">
            Comparativo
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Veja o que está incluído em cada plano antes de criar sua conta.
          </p>
          <div className="mt-4">
            <PlansComparisonTable />
          </div>
        </section>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link to="/register" className={buttonClass('primary', 'sm:min-w-[200px]')}>
            Começar no Free
          </Link>
          <Link to="/login" className={buttonClass('secondary', 'sm:min-w-[200px]')}>
            Já tenho conta
          </Link>
        </div>
      </main>
    </div>
  )
}
