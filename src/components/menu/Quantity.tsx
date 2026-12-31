import { Minus, Plus } from 'lucide-react'

export const MAX_QUANTITY = 99

type QuantityProps = { name: string; quantity: number; onChange: (quantity: number) => void }

export function Quantity({ name, quantity, onChange }: QuantityProps) {
  return (
    <div className="menu-qty" role="group" aria-label={`Quantidade de ${name}`}>
      <button type="button" aria-label={`Tirar um ${name}`} onClick={() => onChange(quantity - 1)}>
        <Minus size={17} strokeWidth={2.8} aria-hidden />
      </button>
      <b className="tabular-nums" aria-live="polite">
        {quantity}
      </b>
      <button
        type="button"
        aria-label={`Adicionar ${name}`}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus size={17} strokeWidth={2.8} aria-hidden />
      </button>
    </div>
  )
}
