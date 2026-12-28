import type { Product } from '@/types/database'
import type { OrderLine } from '@/utils/order'
import { useEffect, useMemo, useState } from 'react'

type Quantities = Record<string, number>

function read(key: string): Quantities {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return {}
    return Object.fromEntries(
      Object.entries(saved).filter(([, q]) => Number.isInteger(q) && q > 0 && q < 100),
    )
  } catch {
    return {}
  }
}

/**
 * Guarda só o prato e a quantidade, até a aba ser fechada. Nome e preço vêm sempre do cardápio
 * atual, e prato que saiu do cardápio sai do pedido.
 */
export function useCart(slug: string, products: Product[]) {
  const key = `cardapiopro.order.${slug}`
  const [quantities, setQuantities] = useState<Quantities>(() => read(key))

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(quantities))
    } catch {
      // Sem armazenamento (navegação privada), o pedido só não sobrevive a recarregar a página.
    }
  }, [key, quantities])

  const lines = useMemo<OrderLine[]>(
    () =>
      products
        .filter((p) => quantities[p.id])
        .map((p) => ({ id: p.id, name: p.name, price: Number(p.price), quantity: quantities[p.id] })),
    [products, quantities],
  )

  return {
    lines,
    quantityOf: (id: string) => quantities[id] ?? 0,
    setQuantity: (id: string, quantity: number) =>
      setQuantities((q) => {
        const next = { ...q, [id]: quantity }
        if (quantity <= 0) delete next[id]
        return next
      }),
    clear: () => setQuantities({}),
  }
}
