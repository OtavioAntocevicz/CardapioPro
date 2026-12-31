import { expect, it } from 'vitest'
import { PLAN_COMPARISON_ROWS, PLAN_MARKETING } from './plans'

it('tabela e preço seguem a configuração', () => {
  const row = (label: string) => PLAN_COMPARISON_ROWS.find((r) => r.label === label)
  expect(row('Pratos no total')).toMatchObject({ free: '5', pro: '50', enterprise: '100' })
  expect(row('Categorias por cardápio')).toMatchObject({ free: '3', pro: '10', enterprise: '50' })
  expect(row('Cardápios por restaurante')).toMatchObject({ free: '1', pro: '1', enterprise: '5' })
  expect(PLAN_MARKETING.pro.priceLabel).toBe('R$ 39,90')
})
