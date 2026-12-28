import { describe, expect, it } from 'vitest'
import { openingHoursError, openStatus, parseOpeningHours, type OpeningHours } from './openingHours'

const SP = 'America/Sao_Paulo' // UTC-3
const week = (days: Record<number, [string, string][]>): OpeningHours =>
  Array.from({ length: 7 }, (_, d) => (days[d] ?? []).map(([open, close]) => ({ open, close })))
// 2027-03-08 é segunda-feira.
const at = (day: number, time: string) => new Date(`2027-03-${String(7 + day).padStart(2, '0')}T${time}:00-03:00`)

describe('openStatus', () => {
  const lunchDinner = week({ 1: [['11:00', '15:00'], ['18:00', '23:00']], 5: [['18:00', '02:00']] })

  it.each([
    [1, '10:59', false, 'Fechado agora, abre às 11:00'],
    [1, '11:00', true, 'Aberto agora, fecha às 15:00'],
    [1, '15:00', false, 'Fechado agora, abre às 18:00'],
    [1, '23:30', false, 'Fechado agora, abre sexta às 18:00'],
    [4, '12:00', false, 'Fechado agora, abre amanhã às 18:00'],
    [6, '01:59', true, 'Aberto agora, fecha às 02:00'],
    [6, '02:00', false, 'Fechado agora, abre segunda às 11:00'],
  ])('dia %i às %s', (day, time, open, text) => {
    expect(openStatus(lunchDinner, at(day, time), SP)).toEqual({ open, text })
  })

  it('sábado que vira domingo', () => {
    const saturday = week({ 6: [['20:00', '03:00']] })
    expect(openStatus(saturday, at(7, '02:00'), SP).open).toBe(true)
    expect(openStatus(saturday, at(7, '03:00'), SP).text).toBe('Fechado agora, abre sábado às 20:00')
  })

  it('usa o fuso do restaurante', () => {
    expect(openStatus(lunchDinner, at(1, '11:30'), 'America/Manaus').open).toBe(false)
  })

  it('24 horas todos os dias não anuncia fechamento', () => {
    const always = week(Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, [['00:00', '00:00']]])))
    expect(openStatus(always, at(3, '04:00'), SP)).toEqual({ open: true, text: 'Aberto agora' })
  })
})

it('ignora dados inválidos', () => {
  expect(parseOpeningHours(null)).toBeNull()
  expect(parseOpeningHours([[], [], [], [], [], [], []])).toBeNull()
  expect(parseOpeningHours([[], [{ open: 'x', close: '10:00' }], [null], [], [], [], [{ open: '10:00', close: '11:00' }]]))
    .toEqual(week({ 6: [['10:00', '11:00']] }))
})

it('aponta horário incompleto ou sobreposto', () => {
  expect(openingHoursError(week({ 1: [['11:00', '']] }))).toMatch(/Segunda: preencha/)
  expect(openingHoursError(week({ 2: [['11:00', '15:00'], ['14:00', '20:00']] }))).toMatch(/Terça.*sobrepõem/)
  expect(openingHoursError(week({ 2: [['18:00', '02:00'], ['11:00', '15:00']] }))).toBeNull()
})
