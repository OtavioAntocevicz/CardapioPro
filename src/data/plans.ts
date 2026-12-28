import { PLAN_LIMITS } from '@/config/planLimits'
import type { Plan } from '@/types/database'

export const PLAN_ORDER: Plan[] = ['free', 'pro', 'enterprise']

/** Preço do Pro por mês, em reais. Aparece na página de planos e na receita do admin. */
export const PRO_MONTHLY_PRICE = 39.9

export type PlanMarketing = {
  id: Plan
  name: string
  tagline: string
  priceLabel: string
  priceNote: string
}

export const PLAN_MARKETING: Record<Plan, PlanMarketing> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Começar sem custo',
    priceLabel: 'R$ 0',
    priceNote: 'Sem prazo. Um cardápio completo no ar.',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Receber pedidos todo dia',
    priceLabel: `R$ ${PRO_MONTHLY_PRICE.toFixed(2).replace('.', ',')}`,
    priceNote: 'Por mês, no Pix. Sem fidelidade.',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Redes e franquias',
    priceLabel: 'Sob consulta',
    priceNote: 'Até 3 restaurantes na mesma conta.',
  },
}

type ComparisonRow = { label: string } & Record<Plan, boolean | string>

const limitRow = (
  label: string,
  key: 'maxRestaurants' | 'maxMenus' | 'maxCategoriesPerMenu' | 'maxProducts',
): ComparisonRow => ({
  label,
  free: String(PLAN_LIMITS.free[key]),
  pro: String(PLAN_LIMITS.pro[key]),
  enterprise: String(PLAN_LIMITS.enterprise[key]),
})

const featureRow = (
  label: string,
  key: 'allowOrders' | 'allowQrCode' | 'allowCustomization',
): ComparisonRow => ({
  label,
  free: PLAN_LIMITS.free[key],
  pro: PLAN_LIMITS.pro[key],
  enterprise: PLAN_LIMITS.enterprise[key],
})

/** Linhas da tabela comparativa (✓ = incluído). */
export const PLAN_COMPARISON_ROWS: ComparisonRow[] = [
  { label: 'Cardápio público com link próprio', free: true, pro: true, enterprise: true },
  { label: 'Endereço, telefone e horário', free: true, pro: true, enterprise: true },
  { label: 'PDF para imprimir', free: true, pro: true, enterprise: true },
  limitRow('Pratos no total', 'maxProducts'),
  limitRow('Categorias por cardápio', 'maxCategoriesPerMenu'),
  limitRow('Cardápios por restaurante', 'maxMenus'),
  limitRow('Restaurantes por conta', 'maxRestaurants'),
  featureRow('Pedido pelo WhatsApp', 'allowOrders'),
  featureRow('QR Code para as mesas', 'allowQrCode'),
  featureRow('Cores, fontes, logo e banner', 'allowCustomization'),
]
