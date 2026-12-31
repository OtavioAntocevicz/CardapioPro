import type { AdminRestaurant } from '@/types/database'
import { expect, it } from 'vitest'
import { isStopped, needsCharge, ownerChat } from './ownerContact'

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
const make = (patch: Partial<AdminRestaurant>) =>
  ({
    name: 'Boteco',
    plan: 'pro',
    effective_plan: 'pro',
    subscription_status: 'active',
    current_period_end: inDays(20),
    created_at: inDays(-100),
    last_seen_at: inDays(-1),
    owner_is_admin: false,
    contact: '11988887777',
    ...patch,
  }) as AdminRestaurant
const text = (r: AdminRestaurant) => new URL(ownerChat(r)!.url).searchParams.get('text')

it('cobra quem vence logo ou venceu, no número do dono', () => {
  const soon = make({ current_period_end: inDays(3) })
  expect(ownerChat(soon)!.url).toMatch(/^https:\/\/wa\.me\/5511988887777\?text=/)
  expect(text(soon)).toMatch(/O plano Pro de Boteco vence em .*São R\$ 39,90 por mês/)
  expect(text(make({ current_period_end: inDays(-10), effective_plan: 'free' }))).toContain('venceu em')
  expect(text(make({ current_period_end: inDays(3), subscription_status: 'trialing' }))).toContain('teste do plano Pro')
  expect(text(make({ current_period_end: inDays(3), plan: 'enterprise', effective_plan: 'enterprise' }))).not.toContain('R$')
})

it('não cobra quem está em dia, pausado, cancelado ou no Free', () => {
  expect(needsCharge(make({}))).toBe(false)
  expect(needsCharge(make({ subscription_status: 'paused', effective_plan: 'free' }))).toBe(false)
  expect(needsCharge(make({ subscription_status: 'canceled', effective_plan: 'free' }))).toBe(false)
  expect(needsCharge(make({ plan: 'free', effective_plan: 'free' }))).toBe(false)
  expect(text(make({}))).toBeNull()
  expect(ownerChat(make({ contact: null }))).toBeNull()
})

it('cliente parado é quem não abre o painel há 30 dias', () => {
  expect(isStopped(make({ last_seen_at: inDays(-29) }))).toBe(false)
  expect(isStopped(make({ last_seen_at: inDays(-31) }))).toBe(true)
  expect(isStopped(make({ last_seen_at: null }))).toBe(true)
  expect(isStopped(make({ last_seen_at: null, created_at: inDays(-2) }))).toBe(false)
  expect(text(make({ last_seen_at: inDays(-31) }))).toContain('Precisa de ajuda')
})
