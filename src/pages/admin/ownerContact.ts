import { PLAN_MARKETING, PRO_MONTHLY_PRICE } from '@/data/plans'
import type { AdminRestaurant } from '@/types/database'
import { formatDate } from '@/utils/date'
import { formatPrice } from '@/utils/format'
import { whatsappUrl } from '@/utils/phone'
import { planSituation } from './planStatus'

export const STOPPED_DAYS = 30

/** Dias desde que o dono usou o painel. Quem nunca entrou conta a partir do cadastro. */
export function daysAway(r: AdminRestaurant, now = Date.now()): number {
  return Math.floor((now - Date.parse(r.last_seen_at ?? r.created_at)) / 86_400_000)
}

export const isStopped = (r: AdminRestaurant) => !r.owner_is_admin && daysAway(r) >= STOPPED_DAYS

/** Plano vencendo ou vencido. Pausado e cancelado foram decisão de alguém, não cobrança esquecida. */
export function needsCharge(r: AdminRestaurant): boolean {
  const { id } = planSituation(r)
  return (
    (id === 'expiring' || id === 'expired') &&
    r.subscription_status !== 'paused' &&
    r.subscription_status !== 'canceled'
  )
}

/** Conversa com o dono, com a mensagem pronta quando há plano a cobrar ou cliente parado. */
export function ownerChat(r: AdminRestaurant): { label: string; url: string } | null {
  if (!r.contact) return null
  if (needsCharge(r)) return { label: 'Cobrar no WhatsApp', url: whatsappUrl(r.contact, chargeText(r)) }
  if (isStopped(r)) return { label: 'Chamar no WhatsApp', url: whatsappUrl(r.contact, stoppedText(r)) }
  return { label: 'WhatsApp', url: whatsappUrl(r.contact) }
}

function chargeText(r: AdminRestaurant): string {
  const plan = PLAN_MARKETING[r.plan].name
  const end = r.current_period_end!
  const verb = Date.parse(end) < Date.now() ? 'venceu' : 'vence'
  const price = r.plan === 'pro' ? ` São ${formatPrice(PRO_MONTHLY_PRICE).replace(/\s/g, ' ')} por mês.` : ''
  return [
    `Olá! Aqui é do CardápioPro.`,
    r.subscription_status === 'trialing'
      ? `O teste do plano ${plan} de ${r.name} ${verb === 'vence' ? 'vai até' : 'terminou em'} ${formatDate(end)}.`
      : `O plano ${plan} de ${r.name} ${verb} em ${formatDate(end)}.`,
    `Quer continuar?${price} Se sim, eu te envio o Pix por aqui.`,
  ].join(' ')
}

function stoppedText(r: AdminRestaurant): string {
  return `Olá! Aqui é do CardápioPro. Vi que faz um tempo que você não entra no painel de ${r.name}. Precisa de ajuda com o cardápio?`
}
