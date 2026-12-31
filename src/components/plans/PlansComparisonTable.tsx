import { PLAN_COMPARISON_ROWS, PLAN_MARKETING, PLAN_ORDER } from '@/data/plans'
import type { Plan } from '@/types/database'
import { Check } from 'lucide-react'

function Cell({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <>
        <Check className="mx-auto" size={20} strokeWidth={3} aria-hidden />
        <span className="sr-only">Sim</span>
      </>
    )
  }
  return value === false ? (
    <span className="text-muted">Não</span>
  ) : (
    <strong className="tabular-nums">{value}</strong>
  )
}

/** `highlightPlan` pinta a coluna do plano atual. */
export function PlansComparisonTable({ highlightPlan = 'pro' }: { highlightPlan?: Plan }) {
  return (
    <table className="table table-compare">
      <thead>
        <tr>
          <th scope="col" className="w-2/5">
            O que tem
          </th>
          {PLAN_ORDER.map((id) => (
            <th key={id} scope="col" className="w-1/5">
              {PLAN_MARKETING[id].name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PLAN_COMPARISON_ROWS.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {PLAN_ORDER.map((id) => (
              <td key={id} className={id === highlightPlan ? 'bg-[#fff1e8]' : undefined}>
                <Cell value={row[id]} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
