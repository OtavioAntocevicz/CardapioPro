import { PriceInput } from '@/components/dish/PriceInput'
import { Switch } from '@/components/ui/Switch'
import { smallPhoto } from '@/utils/photo'
import { Pencil, Utensils } from 'lucide-react'

type DishRowProps = {
  dish: { name: string; price: number; image_url: string | null; is_available: boolean }
  detail?: string
  onEdit?: () => void
  onPreviewPrice?: (price: number | null) => void
  onPrice: (price: number) => void
  onAvailable: (available: boolean) => void
}

/** Prato na lista do painel: preço e disponibilidade mudam sem abrir nada. */
export function DishRow({ dish, detail, onEdit, onPreviewPrice, onPrice, onAvailable }: DishRowProps) {
  return (
    <article className={`dish ${dish.is_available ? '' : 'dish-off'}`}>
      {dish.image_url ? (
        <img className="dish-photo" src={smallPhoto(dish.image_url)} alt="" loading="lazy" />
      ) : (
        <span className="dish-photo">
          <Utensils size={22} aria-hidden />
        </span>
      )}
      {onEdit ? (
        <button type="button" className="dish-name" onClick={onEdit}>
          {dish.name}
          {detail ? <small>{detail}</small> : null}
        </button>
      ) : (
        <strong className="dish-name flex items-center">{dish.name}</strong>
      )}
      <PriceInput label={`Preço de ${dish.name}`} value={dish.price} onPreview={onPreviewPrice} onSave={onPrice} />
      <Switch checked={dish.is_available} label={`${dish.name} no cardápio`} onChange={onAvailable} />
      {onEdit ? (
        <button type="button" className="icon-btn dish-edit" aria-label={`Editar ${dish.name}`} onClick={onEdit}>
          <Pencil size={19} aria-hidden />
        </button>
      ) : null}
    </article>
  )
}
