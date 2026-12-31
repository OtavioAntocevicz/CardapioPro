import type { Plan, Restaurant } from '@/types/database'

export type PlanLimits = {
  maxRestaurants: number
  maxMenus: number
  maxCategoriesPerMenu: number
  maxProducts: number
  allowQrCode: boolean
  allowCustomization: boolean
  allowOrders: boolean
}

/**
 * Pedido pelo WhatsApp, desligado em todos os planos. Para voltar, mude para `true` e recoloque o recurso
 * nos textos do site, dos planos, dos Termos e da Privacidade.
 */
export const ORDERS_AVAILABLE: boolean = false

/** Os mesmos números estão em `plan_limits` no banco. Mude os dois juntos. */
export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  free: {
    maxRestaurants: 1,
    maxMenus: 1,
    maxCategoriesPerMenu: 3,
    maxProducts: 5,
    allowQrCode: false,
    allowCustomization: false,
    allowOrders: false,
  },
  pro: {
    maxRestaurants: 1,
    maxMenus: 1,
    maxCategoriesPerMenu: 10,
    maxProducts: 50,
    allowQrCode: true,
    allowCustomization: true,
    allowOrders: ORDERS_AVAILABLE,
  },
  enterprise: {
    maxRestaurants: 3,
    maxMenus: 5,
    maxCategoriesPerMenu: 50,
    maxProducts: 100,
    allowQrCode: true,
    allowCustomization: true,
    allowOrders: ORDERS_AVAILABLE,
  },
}

export const GRACE_DAYS = 3
const DAY_MS = 86_400_000

type Subscription = Pick<Restaurant, 'plan' | 'subscription_status' | 'current_period_end'>

/** Plano que vale agora. A mesma regra está em `effective_plan` no banco. */
export function effectivePlan(sub: Subscription | null | undefined, now = Date.now()): Plan {
  if (!sub || sub.plan === 'free' || sub.subscription_status === 'paused') return 'free'
  const end = sub.current_period_end ? Date.parse(sub.current_period_end) : null
  if (sub.subscription_status === 'canceled') return end !== null && end > now ? sub.plan : 'free'
  return end === null || end + GRACE_DAYS * DAY_MS > now ? sub.plan : 'free'
}

/** Dias até o vencimento (negativo se já venceu). `null` quando não há vencimento. */
export function daysToExpire(sub: Subscription, now = Date.now()): number | null {
  if (sub.plan === 'free' || !sub.current_period_end) return null
  return Math.ceil((Date.parse(sub.current_period_end) - now) / DAY_MS)
}

export function getPlanLimits(sub: Subscription | null | undefined): PlanLimits {
  return PLAN_LIMITS[effectivePlan(sub)]
}

const LIMIT_MESSAGES: Record<string, string> = {
  max_restaurants: 'Você atingiu o limite de restaurantes do seu plano.',
  max_menus: 'Você atingiu o limite de cardápios do seu plano.',
  max_categories_per_menu: 'Você atingiu o limite de categorias por cardápio do seu plano.',
  max_products: 'Você atingiu o limite de pratos do seu plano.',
  customization: 'A personalização não está incluída no seu plano atual.',
}

/** Troca o código de limite do banco por uma frase. Outras mensagens passam direto. */
export function limitMessage(message: string): string {
  const code = message.match(/plan_limit_exceeded:(\w+)/)?.[1]
  return (code && LIMIT_MESSAGES[code]) || message
}
