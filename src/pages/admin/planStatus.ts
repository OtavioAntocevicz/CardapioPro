import { daysToExpire, GRACE_DAYS } from '@/config/planLimits'
import { PLAN_MARKETING } from '@/data/plans'
import type { AdminRestaurant } from '@/types/database'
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

export const SITUATION_CLASS: Record<PlanSituation['id'], string> = {
  free: 'text-slate-600 dark:text-slate-400',
  ok: 'text-emerald-700 dark:text-emerald-300',
  courtesy: 'text-slate-700 dark:text-slate-300',
  expiring: 'text-amber-800 dark:text-amber-300',
  expired: 'text-red-700 dark:text-red-300',
}
