import { daysToExpire, effectivePlan } from '@/config/planLimits'
import { PLAN_MARKETING } from '@/data/plans'
import type { Restaurant } from '@/types/database'
import { formatDate } from '@/utils/date'
import { Link } from 'react-router-dom'

/** Avisa o dono quando o plano pago está para vencer, venceu ou foi interrompido. */
export function PlanNotice({ restaurant }: { restaurant: Restaurant }) {
  if (restaurant.plan === 'free') return null
  const name = PLAN_MARKETING[restaurant.plan].name
  const days = daysToExpire(restaurant)
  const end = restaurant.current_period_end

  let title: string
  if (effectivePlan(restaurant) === 'free') {
    title = `Seu plano ${name} não está mais ativo`
  } else if (days !== null && days <= 0) {
    title = `Seu plano ${name} venceu em ${formatDate(end!)}`
  } else if (days !== null && days <= 7) {
    title = `Seu plano ${name} vence em ${formatDate(end!)}`
  } else {
    return null
  }

  return (
    <div className="mb-6 rounded-2xl bg-mustard-300 px-5 py-4 text-brand-950" role="status">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-[70ch]">
        {effectivePlan(restaurant) === 'free'
          ? 'O cardápio continua no ar com todos os pratos, mas sem visual próprio, pedidos pelo WhatsApp e QR Code. Nada foi apagado: tudo volta quando você renovar.'
          : 'Renove para manter o visual próprio, os pedidos pelo WhatsApp e o QR Code.'}{' '}
        <Link to="/app/plans" className="font-semibold underline underline-offset-4">
          Renovar
        </Link>
      </p>
    </div>
  )
}
