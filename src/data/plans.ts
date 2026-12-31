import { PLAN_LIMITS } from '@/config/planLimits'
import type { Plan } from '@/types/database'

export const PLAN_ORDER: Plan[] = ['free', 'pro', 'enterprise']

/** Preço do Pro por mês, em reais. Aparece na página de planos e na receita do admin. */
export const PRO_MONTHLY_PRICE = 39.9

export type PlanMarketing = {
  id: Plan
  name: string
  priceLabel: string
  priceNote: string
  highlights: string[]
}

export const PLAN_MARKETING: Record<Plan, PlanMarketing> = {
  free: {
    id: 'free',
    name: 'Free',
    priceLabel: 'R$ 0',
    priceNote: 'Sem prazo',
    highlights: [
      `${PLAN_LIMITS.free.maxProducts} pratos e ${PLAN_LIMITS.free.maxCategoriesPerMenu} categorias`,
      'Um cardápio no ar',
      'PDF para imprimir',
      'Endereço, telefone e horário',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceLabel: `R$ ${PRO_MONTHLY_PRICE.toFixed(2).replace('.', ',')}`,
    priceNote: 'por mês, no Pix, sem fidelidade',
    highlights: [
      `${PLAN_LIMITS.pro.maxProducts} pratos e ${PLAN_LIMITS.pro.maxCategoriesPerMenu} categorias`,
      'Um cardápio no ar',
      'QR Code para as mesas',
      'Suas cores, letra, logo e capa',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    priceLabel: 'Sob consulta',
    priceNote: 'para redes e franquias',
    highlights: [
      'Tudo do Pro',
      `${PLAN_LIMITS.enterprise.maxProducts} pratos e ${PLAN_LIMITS.enterprise.maxCategoriesPerMenu} categorias`,
      `Até ${PLAN_LIMITS.enterprise.maxMenus} cardápios`,
      `Até ${PLAN_LIMITS.enterprise.maxRestaurants} restaurantes na mesma conta`,
    ],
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
  key: 'allowQrCode' | 'allowCustomization',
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
  featureRow('QR Code para as mesas', 'allowQrCode'),
  featureRow('Cores, letra, logo e capa', 'allowCustomization'),
]
