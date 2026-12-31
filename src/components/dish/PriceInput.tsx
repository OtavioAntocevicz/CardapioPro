import { showToast } from '@/store/toastStore'
import { parsePrice, priceToInput } from '@/utils/format'
import { useState } from 'react'

type PriceInputProps = {
  label: string
  value: number
  /** Chamado a cada tecla com um preço válido, e com `null` ao desistir. */
  onPreview?: (price: number | null) => void
  onSave: (price: number) => void
}

/** Preço editado na própria lista. Enter ou sair do campo salva, Esc desfaz. */
export function PriceInput({ label, value, onPreview, onSave }: PriceInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? priceToInput(value)
  const invalid = draft !== null && parsePrice(draft) === null

  function finish() {
    if (draft === null) return
    const price = parsePrice(draft)
    setDraft(null)
    onPreview?.(null)
    if (price === null) showToast('O preço não mudou. Escreva como 29,90.')
    else if (price !== value) onSave(price)
  }

  return (
    <label className="price tabular-nums">
      <span className="sr-only">{label}</span>
      R$
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        aria-invalid={invalid}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const next = e.target.value.replace(/[^\d.,]/g, '')
          setDraft(next)
          const price = parsePrice(next)
          if (price !== null) onPreview?.(price)
        }}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape' && draft !== null) {
            e.preventDefault()
            setDraft(null)
            onPreview?.(null)
          }
        }}
      />
    </label>
  )
}
