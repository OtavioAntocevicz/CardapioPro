import type { SubscriptionStatus } from '@/types/database'
import { describe, expect, it } from 'vitest'
import { daysToExpire, effectivePlan, getPlanLimits, limitMessage } from './planLimits'

const NOW = Date.parse('2027-03-10T12:00:00Z')
const sub = (subscription_status: SubscriptionStatus, current_period_end: string | null) => ({
  plan: 'pro' as const,
  subscription_status,
  current_period_end,
})

describe('effectivePlan', () => {
  // Os mesmos casos rodam contra o banco em supabase/tests.
  it.each([
    ['active', null, 'pro'],
    ['manual', null, 'pro'],
    ['active', '2027-03-11T12:00:00Z', 'pro'],
    ['active', '2027-03-08T12:00:00Z', 'pro'],
    ['active', '2027-03-06T12:00:00Z', 'free'],
    ['trialing', '2027-03-06T12:00:00Z', 'free'],
    ['canceled', '2027-03-11T12:00:00Z', 'pro'],
    ['canceled', '2027-03-10T11:00:00Z', 'free'],
    ['canceled', null, 'free'],
    ['paused', '2027-03-19T12:00:00Z', 'free'],
  ] as const)('%s até %s vale %s', (status, end, plan) => {
    expect(effectivePlan(sub(status, end), NOW)).toBe(plan)
  })

  it('sem restaurante vale o Free', () => {
    expect(effectivePlan(null)).toBe('free')
    expect(getPlanLimits(undefined)).toMatchObject({ maxProducts: 30, allowOrders: false })
  })
})

it('conta os dias até o vencimento', () => {
  expect(daysToExpire(sub('active', '2027-03-15T12:00:00Z'), NOW)).toBe(5)
  expect(daysToExpire(sub('active', '2027-03-08T12:00:00Z'), NOW)).toBe(-2)
  expect(daysToExpire(sub('active', null), NOW)).toBeNull()
})

it('traduz o código de limite e mantém outras mensagens', () => {
  expect(limitMessage('plan_limit_exceeded:max_products')).toMatch(/limite de pratos/)
  expect(limitMessage('Falha de rede')).toBe('Falha de rede')
})
