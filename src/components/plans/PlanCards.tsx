import { PlansComparisonTable } from '@/components/plans/PlansComparisonTable'
import { buttonClass } from '@/components/ui/buttonClass'
import { LEGAL } from '@/config/legal'
import { PLAN_MARKETING, PLAN_ORDER } from '@/data/plans'
import type { Plan } from '@/types/database'
import { Link } from 'react-router-dom'

const CTA: Record<Plan, string> = {
  free: 'Criar grátis',
  pro: 'Começar e assinar o Pro',
  enterprise: 'Falar com a gente',
}

/** Os três planos e a comparação, no site. */
export function PlanCards({ comparisonOpen = false }: { comparisonOpen?: boolean }) {
  return (
    <div className="bento">
      {PLAN_ORDER.map((id) => {
        const plan = PLAN_MARKETING[id]
        const pro = id === 'pro'
        return (
          <article
            key={id}
            className={`card flex flex-col p-8 sm:rounded-[40px] ${pro ? 'card-flame [--c:6]' : '[--c:3]'}`}
          >
            <h3 className="text-[22px]">{plan.name}</h3>
            <p
              className={`mt-[18px] whitespace-nowrap font-extrabold tracking-[-0.05em] ${
                pro ? 'text-[clamp(60px,7vw,92px)] leading-none' : 'text-[32px] leading-[1.05]'
              }`}
            >
              {plan.priceLabel}
            </p>
            <p className="mt-1.5">{plan.priceNote}</p>
            <ul
              className={`mb-7 mt-6 grid gap-[9px] ${pro ? 'font-semibold sm:grid-cols-2' : ''}`}
            >
              {plan.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            {id === 'enterprise' ? (
              <a
                href={`mailto:${LEGAL.contactEmail}?subject=${encodeURIComponent('CardápioPro Enterprise')}`}
                className={buttonClass('quiet', 'mt-auto')}
              >
                {CTA[id]}
              </a>
            ) : (
              <Link to="/register" className={buttonClass(pro ? 'primary' : 'quiet', 'mt-auto')}>
                {CTA[id]}
              </Link>
            )}
          </article>
        )
      })}
      <div className="card sm:rounded-[40px] sm:px-8">
        <details open={comparisonOpen}>
          <summary className="flex min-h-12 items-center text-lg font-bold">Comparar tudo, item por item</summary>
          <div className="mt-3.5">
            <PlansComparisonTable />
          </div>
        </details>
      </div>
    </div>
  )
}
