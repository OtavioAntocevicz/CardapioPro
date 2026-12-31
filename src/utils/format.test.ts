import { describe, expect, it } from 'vitest'
import { formatBytes, formatPrice, parsePrice, priceToInput } from './format'

describe('formatPrice', () => {
  it('formata valor em real (pt-BR)', () => {
    const s = formatPrice(12.9)
    expect(s).toContain('12,90')
    expect(s).toMatch(/R\$\s*12,90/)
  })

  it('formata zero', () => {
    expect(formatPrice(0)).toMatch(/R\$\s*0,00/)
  })
})

describe('parsePrice', () => {
  it.each([
    ['1.234,50', 1234.5],
    ['1.234', 1234],
    ['1.234.567,89', 1234567.89],
    ['12,90', 12.9],
    ['12,9', 12.9],
    ['12.90', 12.9],
    ['12', 12],
    ['0', 0],
    ['0,50', 0.5],
    ['R$ 1.234,50', 1234.5],
  ])('lê %s', (input, expected) => {
    expect(parsePrice(input)).toBe(expected)
  })

  it.each(['', 'abc', '-5', '12,345', '1,234.50', '12abc', '0.500', '1.23,4', '99999999999'])(
    'recusa %j em vez de adivinhar',
    (input) => {
      expect(parsePrice(input)).toBeNull()
    },
  )

  it('o valor do campo de edição volta igual', () => {
    for (const n of [0, 7, 38.9, 1234.5]) expect(parsePrice(priceToInput(n))).toBe(n)
  })
})

describe('formatBytes', () => {
  it.each([
    [0, '0 KB'],
    [8_192, '8 KB'],
    [27_400_000, '27,4 MB'],
    [500_000_000, '500 MB'],
    [1_000_000_000, '1 GB'],
  ])('%d vira %s', (bytes, text) => expect(formatBytes(bytes)).toBe(text))
})
