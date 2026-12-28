import type { MenuTone } from '@/utils/menuTheme'
import { Minus, Plus } from 'lucide-react'

type QuantityControlProps = {
  name: string
  quantity: number
  tone: MenuTone
  onChange: (quantity: number) => void
}

const MAX_QUANTITY = 99

export function QuantityControl({ name, quantity, tone, onChange }: QuantityControlProps) {
  const button =
    'flex h-10 w-10 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current'

  if (quantity === 0) {
    return (
      <button
        type="button"
        className="inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        style={{ borderColor: tone.accent }}
        onClick={() => onChange(1)}
        aria-label={`Adicionar ${name} ao pedido`}
      >
        <Plus className="h-4 w-4" aria-hidden />
        Adicionar
      </button>
    )
  }

  return (
    <div
      className="inline-flex items-center rounded-lg"
      style={{ backgroundColor: tone.accent, color: tone.accentFg }}
      role="group"
      aria-label={`Quantidade de ${name}`}
    >
      <button type="button" className={button} onClick={() => onChange(quantity - 1)} aria-label={`Tirar um ${name}`}>
        <Minus className="h-4 w-4" aria-hidden />
      </button>
      <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={button}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => onChange(quantity + 1)}
        aria-label={`Mais um ${name}`}
      >
        <Plus className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}
