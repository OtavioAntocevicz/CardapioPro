import type { Category, Product } from '@/types/database'

export type MenuProduct = Pick<
  Product,
  'id' | 'name' | 'description' | 'price' | 'image_url' | 'highlight_badge'
>
export type MenuSection = { id: string; label: string; items: MenuProduct[] }

/** Pratos no ar, agrupados na ordem das categorias. Os sem categoria ficam por último. */
export function menuSections(
  categories: Pick<Category, 'id' | 'name'>[],
  products: (MenuProduct & Pick<Product, 'category_id' | 'is_available'>)[],
): MenuSection[] {
  const available = products.filter((p) => p.is_available)
  const known = new Set(categories.map((c) => c.id))
  return [
    ...categories.map((c) => ({
      id: c.id,
      label: c.name,
      items: available.filter((p) => p.category_id === c.id),
    })),
    {
      id: 'none',
      label: 'Outros',
      items: available.filter((p) => !p.category_id || !known.has(p.category_id)),
    },
  ].filter((s) => s.items.length > 0)
}
