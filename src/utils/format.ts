export function formatPrice(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Preço digitado à brasileira (`1.234,50`, `12,9`, `R$ 12`) ou com ponto decimal (`12.90`). */
export function parsePrice(input: string): number | null {
  const s = input.replace(/R\$|\s/g, '')
  let normalized: string
  if (/^(\d+|[1-9]\d{0,2}(\.\d{3})+)(,\d{1,2})?$/.test(s)) {
    normalized = s.replaceAll('.', '').replace(',', '.')
  } else if (/^\d+\.\d{1,2}$/.test(s)) {
    normalized = s
  } else {
    return null
  }
  const n = Number(normalized)
  // Teto da coluna numeric(12, 2).
  return n < 1e10 ? n : null
}

/** Valor para o campo de edição: `1234.5` vira `1234,50`. */
export function priceToInput(n: number): string {
  return n.toFixed(2).replace('.', ',')
}
