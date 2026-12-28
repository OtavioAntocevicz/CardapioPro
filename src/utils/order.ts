import { formatPrice } from './format'

export type OrderLine = { id: string; name: string; price: number; quantity: number }
export type OrderType = 'table' | 'pickup' | 'delivery'

export const ORDER_TYPES: { id: OrderType; label: string }[] = [
  { id: 'table', label: 'Comer aqui' },
  { id: 'pickup', label: 'Retirar' },
  { id: 'delivery', label: 'Entrega' },
]

export const PAYMENT_METHODS = ['Pix', 'Cartão', 'Dinheiro']

export type OrderDetails = {
  type: OrderType
  name: string
  /** Mesa ou endereço, conforme o tipo. */
  place: string
  payment: string
  note: string
}

/** Soma em centavos para não acumular erro de ponto flutuante. */
export function orderTotal(lines: OrderLine[]): number {
  return lines.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100
}

export function orderMessage(restaurantName: string, lines: OrderLine[], details: OrderDetails): string {
  const type = ORDER_TYPES.find((t) => t.id === details.type)!.label
  const place = details.place.trim()
  const note = details.note.trim()
  return [
    `*Pedido para ${restaurantName}*`,
    '',
    ...lines.map((l) => `${l.quantity}x ${l.name}: ${formatPrice(orderTotal([l]))}`),
    '',
    `*Total dos itens: ${formatPrice(orderTotal(lines))}*`,
    ...(details.type === 'delivery' ? ['Taxa de entrega a confirmar'] : []),
    '',
    `Nome: ${details.name.trim()}`,
    `Tipo: ${type}`,
    ...(details.type === 'table' && place ? [`Mesa: ${place}`] : []),
    ...(details.type === 'delivery' ? [`Endereço: ${place}`] : []),
    `Pagamento: ${details.payment}`,
    ...(note ? [`Observação: ${note}`] : []),
  ].join('\n')
}
