import { Button } from '@/components/ui/Button'
import { Drawer } from '@/components/ui/Drawer'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { Switch } from '@/components/ui/Switch'
import { limitMessage } from '@/config/planLimits'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { createProduct, deleteProduct, updateProduct, uploadProductImage } from '@/services/products'
import { removeImages } from '@/services/storage'
import { showToast } from '@/store/toastStore'
import type { Category, Product, ProductHighlightBadge } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { parsePrice, priceToInput } from '@/utils/format'
import { BADGE_LABELS } from '@/utils/productBadges'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

type DishDrawerProps = {
  restaurantId: string
  menuId: string
  categories: Category[]
  /** Sem prato, cadastra um novo. */
  dish: Product | null
  initialCategoryId?: string | null
  onClose: () => void
}

const BADGES: { id: ProductHighlightBadge | 'none'; label: string }[] = [
  { id: 'none', label: 'Nenhum' },
  { id: 'bestseller', label: BADGE_LABELS.bestseller },
  { id: 'new', label: BADGE_LABELS.new },
  { id: 'special', label: BADGE_LABELS.special },
]

export function DishDrawer({
  restaurantId,
  menuId,
  categories,
  dish,
  initialCategoryId = null,
  onClose,
}: DishDrawerProps) {
  const qc = useQueryClient()
  const [initial] = useState(() => ({
    name: dish?.name ?? '',
    description: dish?.description ?? '',
    price: dish ? priceToInput(Number(dish.price)) : '',
    categoryId: (dish ? dish.category_id : initialCategoryId) ?? '',
    badge: dish?.highlight_badge ?? ('none' as const),
    available: dish?.is_available ?? true,
    imageUrl: dish?.image_url ?? null,
  }))
  const [form, setForm] = useState<
    Omit<typeof initial, 'badge'> & { badge: ProductHighlightBadge | 'none' }
  >(initial)
  const [file, setFile] = useState<File | null>(null)
  const [touched, setTouched] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const filePreview = useObjectUrl(file)
  const photo = filePreview ?? form.imageUrl
  const price = parsePrice(form.price)
  const dirty = file !== null || JSON.stringify(form) !== JSON.stringify(initial)

  const save = useMutation({
    mutationFn: async (priceValue: number) => {
      const image_url = file ? await uploadProductImage(restaurantId, file) : form.imageUrl
      const fields = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: priceValue,
        category_id: form.categoryId || null,
        image_url,
        highlight_badge: form.badge === 'none' ? null : form.badge,
        is_available: form.available,
      }
      if (!dish) return createProduct({ ...fields, restaurant_id: restaurantId, menu_id: menuId })
      const saved = await updateProduct(dish.id, fields)
      if (dish.image_url !== image_url) await removeImages([dish.image_url])
      return saved
    },
    onSuccess: (saved) => {
      void qc.invalidateQueries({ queryKey: ['products', restaurantId] })
      showToast(dish ? `${saved.name} salvo` : `${saved.name} entrou no cardápio`)
      onClose()
    },
  })

  const remove = useMutation({
    mutationFn: deleteProduct,
    onSuccess: (_data, removed) => {
      qc.setQueryData<Product[]>(['products', restaurantId], (list) => list?.filter((p) => p.id !== removed.id))
      showToast(`${dish!.name} excluído`)
      onClose()
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (form.name.trim() && price !== null) save.mutate(price)
  }

  const error = save.error ?? remove.error
  const busy = save.isPending || remove.isPending

  return (
    <Drawer title={dish ? 'Editar prato' : 'Novo prato'} dirty={dirty} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit} noValidate>
        <div className="grid flex-1 content-start gap-[18px] overflow-y-auto px-[26px] pb-[26px] pt-1">
          <div>
            <div className="relative grid h-[210px] place-items-center overflow-hidden rounded-3xl bg-paper px-6 text-center text-muted">
              {photo ? (
                <img src={photo} alt="" className="absolute inset-0 size-full object-cover" />
              ) : (
                <div>
                  <ImagePlus size={30} className="mx-auto" aria-hidden />
                  <p>Sem foto, o prato aparece só com texto.</p>
                </div>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="btn btn-quiet relative focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
                {photo ? 'Trocar foto' : 'Enviar foto'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const picked = e.target.files?.[0]
                    if (picked) setFile(picked)
                    e.target.value = ''
                  }}
                />
              </label>
              {photo ? (
                <Button
                  variant="quiet"
                  onClick={() => {
                    setFile(null)
                    set({ imageUrl: null })
                  }}
                >
                  Remover foto
                </Button>
              ) : null}
            </div>
          </div>
          <Input
            label="Nome"
            placeholder="Ex.: Feijoada completa"
            maxLength={120}
            value={form.name}
            error={touched && !form.name.trim() ? 'Escreva o nome do prato.' : null}
            onChange={(e) => set({ name: e.target.value })}
          />
          <Textarea
            label="Descrição"
            placeholder="O que vem no prato"
            maxLength={500}
            className="min-h-20"
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
          <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
            <Input
              label="Preço, em R$"
              inputMode="decimal"
              placeholder="12,90"
              value={form.price}
              error={touched && price === null ? 'Escreva como 12,90.' : null}
              onChange={(e) => set({ price: e.target.value })}
            />
            <Select label="Categoria" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
              <option value="">Sem categoria</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <p className="field-label">Selo</p>
            <Segmented label="Selo" options={BADGES} value={form.badge} onChange={(badge) => set({ badge })} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <strong>No cardápio</strong>
            <Switch checked={form.available} label="No cardápio" onChange={(available) => set({ available })} />
          </div>
        </div>
        <footer className="shrink-0 bg-paper p-4">
          {error ? (
            <p className="field-error mb-3 mt-0" role="alert">
              {limitMessage(errorMessage(error, 'Não deu para salvar. Tente de novo.'))}
            </p>
          ) : null}
          {deleting && dish ? (
            <>
              <p className="mb-3 px-2">
                <strong>Excluir {dish.name}?</strong> A foto também é apagada e não dá para desfazer.
              </p>
              <div className="flex gap-2">
                <Button variant="light" className="flex-1" autoFocus onClick={() => setDeleting(false)}>
                  Manter
                </Button>
                <Button className="flex-1 bg-danger" loading={remove.isPending} onClick={() => remove.mutate(dish)}>
                  Excluir
                </Button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              {dish ? (
                <Button variant="light" disabled={busy} onClick={() => setDeleting(true)}>
                  <Trash2 size={18} aria-hidden />
                  Excluir
                </Button>
              ) : null}
              <Button type="submit" className="flex-1" loading={save.isPending}>
                {dish ? 'Salvar' : 'Cadastrar'}
              </Button>
            </div>
          )}
        </footer>
      </form>
    </Drawer>
  )
}
