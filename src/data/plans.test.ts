import { expect, it } from 'vitest'
import { PLAN_COMPARISON_ROWS, PLAN_MARKETING } from './plans'

it('tabela e preço seguem a configuração', () => {
  const row = (label: string) => PLAN_COMPARISON_ROWS.find((r) => r.label === label)
  expect(row('Pratos no total')).toMatchObject({ free: '30', pro: '300' })
  expect(row('Pedido pelo WhatsApp')).toMatchObject({ free: false, pro: true })
  expect(PLAN_MARKETING.pro.priceLabel).toBe('R$ 39,90')
})
