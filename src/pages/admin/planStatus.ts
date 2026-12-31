import { daysToExpire, GRACE_DAYS } from '@/config/planLimits'
import { PLAN_MARKETING } from '@/data/plans'
import type { AdminAuditLog, AdminRestaurant, Plan, SubscriptionStatus } from '@/types/database'
import { formatDate } from '@/utils/date'

export type PlanSituation = {
  id: 'free' | 'ok' | 'courtesy' | 'expiring' | 'expired'
  text: string
}

export const EXPIRING_DAYS = 7

export function planSituation(r: AdminRestaurant): PlanSituation {
  if (r.plan === 'free') return { id: 'free', text: 'Free' }
  const name = PLAN_MARKETING[r.plan].name
  const end = r.current_period_end
  if (r.effective_plan === 'free') {
    if (r.subscription_status === 'paused') return { id: 'expired', text: `${name} pausado` }
    if (r.subscription_status === 'canceled') return { id: 'expired', text: `${name} cancelado` }
    return { id: 'expired', text: `${name} vencido em ${formatDate(end!)}` }
  }
  if (!end) return { id: 'courtesy', text: `${name} sem vencimento` }
  const days = daysToExpire(r)!
  if (days <= 0) return { id: 'expiring', text: `${name} venceu, tolerância de ${GRACE_DAYS} dias` }
  const kind = r.subscription_status === 'trialing' ? 'em teste até' : 'até'
  return { id: days <= EXPIRING_DAYS ? 'expiring' : 'ok', text: `${name} ${kind} ${formatDate(end)}` }
}

/** Entra na receita quem está em dia e tem vencimento. Cortesia e teste ficam de fora. */
export function isPaying(r: AdminRestaurant): boolean {
  return r.effective_plan === 'pro' && r.subscription_status === 'active' && r.current_period_end !== null
}

export const SITUATION_TAG: Record<PlanSituation['id'], string> = {
  free: '',
  ok: 'tag-ink',
  courtesy: '',
  expiring: 'tag-warm',
  expired: 'bg-danger text-white',
}

export const STATUS_OPTIONS: { id: SubscriptionStatus; label: string; hint: string }[] = [
  { id: 'active', label: 'Pago', hint: `Vale até o vencimento, mais ${GRACE_DAYS} dias de tolerância.` },
  { id: 'trialing', label: 'Em teste', hint: 'Igual ao pago, mas não entra na receita.' },
  { id: 'manual', label: 'Cortesia', hint: 'Sem data de vencimento.' },
  { id: 'paused', label: 'Pausado', hint: 'Fica com os limites do Free até você reativar.' },
  { id: 'canceled', label: 'Cancelado', hint: 'Vale até a data já paga e depois volta ao Free.' },
]

const describePlan = (plan: Plan | null, status: SubscriptionStatus | null) => {
  if (!plan) return 'sem registro'
  if (plan === 'free') return 'Free'
  const label = STATUS_OPTIONS.find((o) => o.id === (status ?? 'manual'))?.label ?? status
  return `${PLAN_MARKETING[plan].name} (${label?.toLowerCase()})`
}

export function auditText(log: AdminAuditLog): string {
  if (log.action === 'transfer') return 'Restaurante transferido para outra conta'
  const until = log.new_period_end ? `, até ${formatDate(log.new_period_end)}` : ''
  return `De ${describePlan(log.old_plan, log.old_status)} para ${describePlan(log.new_plan, log.new_status)}${until}`
}
