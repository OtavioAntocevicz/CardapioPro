import { expect, it } from 'vitest'
import { addMonths, endOfDayIso, toDateInput } from './date'

it('soma meses respeitando o último dia', () => {
  expect(toDateInput(addMonths(new Date(2027, 0, 31), 1))).toBe('2027-02-28')
  expect(toDateInput(addMonths(new Date(2027, 11, 10), 1))).toBe('2028-01-10')
})

it('data vai e volta pelo campo sem mudar de dia', () => {
  expect(toDateInput(new Date(endOfDayIso('2027-03-10')))).toBe('2027-03-10')
})
