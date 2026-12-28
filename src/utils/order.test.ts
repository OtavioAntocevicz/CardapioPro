import { describe, expect, it } from 'vitest'
import { orderMessage, orderTotal } from './order'
import { formatPhone, parsePhone, whatsappUrl } from './phone'

const lines = [
  { id: 'a', name: 'Coxinha & cia', price: 8.1, quantity: 3 },
  { id: 'b', name: 'Suco', price: 0.1, quantity: 1 },
]
const details = { type: 'delivery', name: ' Ana ', place: 'Rua A, 10', payment: 'Pix', note: '' } as const

describe('pedido', () => {
  it('soma sem erro de centavos', () => {
    expect(orderTotal(lines)).toBe(24.4)
  })

  it('monta a mensagem de entrega', () => {
    const text = orderMessage('Boteco', lines, details).replaceAll('\u00a0', ' ')
    expect(text).toContain('3x Coxinha & cia: R$ 24,30')
    expect(text).toContain('*Total dos itens: R$ 24,40*\nTaxa de entrega a confirmar')
    expect(text).toContain('Nome: Ana\nTipo: Entrega\nEndereço: Rua A, 10\nPagamento: Pix')
    expect(text).not.toContain('Observação')
  })

  it('mesa é opcional', () => {
    expect(orderMessage('B', lines, { ...details, type: 'table', place: '' })).not.toContain('Mesa')
    expect(orderMessage('B', lines, { ...details, type: 'table', place: '7' })).toContain('Mesa: 7')
  })
})

describe('telefone', () => {
  it.each([
    ['(11) 99999-8888', '11999998888'],
    ['+55 11 3333-4444', '1133334444'],
    ['011 99999 8888', '11999998888'],
    // DDD 55 (Rio Grande do Sul) não é código do país.
    ['55 99999-8888', '55999998888'],
    ['9999-8888', null],
    ['', null],
  ])('%s', (input, expected) => {
    expect(parsePhone(input)).toBe(expected)
  })

  it('formata e gera o link', () => {
    expect(formatPhone('11999998888')).toBe('(11) 99999-8888')
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444')
    expect(whatsappUrl('11999998888', 'a & b\nc')).toBe('https://wa.me/5511999998888?text=a%20%26%20b%0Ac')
  })
})
