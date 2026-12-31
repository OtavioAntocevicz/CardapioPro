import { getPlanLimits } from '@/config/planLimits'
import type { MenuRestaurant } from '@/components/menu/MenuView'
import { fetchCategories } from '@/services/categories'
import { fetchMenus } from '@/services/menus'
import { fetchProducts, updateProduct } from '@/services/products'
import { showToast } from '@/store/toastStore'
import type { Category, Menu, Product, ProductUpdate, Restaurant } from '@/types/database'
import { DEFAULT_RESTAURANT_THEME, type RestaurantTheme } from '@/types/theme'
import { getSelectedMenuId, setSelectedMenuId } from '@/utils/menuSelection'
import { parseRestaurantTheme } from '@/utils/menuTheme'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

const NO_MENUS: Menu[] = []
const NO_CATEGORIES: Category[] = []
const NO_PRODUCTS: Product[] = []

/** Cardápios, categorias e pratos do restaurante, e o cardápio aberto no painel. */
export function useMyMenu(restaurantId: string) {
  const menusQuery = useQuery({ queryKey: ['menus', restaurantId], queryFn: () => fetchMenus(restaurantId) })
  const categoriesQuery = useQuery({
    queryKey: ['categories', restaurantId],
    queryFn: () => fetchCategories(restaurantId),
  })
  const productsQuery = useQuery({
    queryKey: ['products', restaurantId],
    queryFn: () => fetchProducts(restaurantId),
  })
  const [chosenId, setChosenId] = useState(getSelectedMenuId)

  const menus = menusQuery.data ?? NO_MENUS
  const queries = [menusQuery, categoriesQuery, productsQuery]
  const liveMenu = menus.find((m) => m.is_active)
  return {
    menus,
    categories: categoriesQuery.data ?? NO_CATEGORIES,
    products: productsQuery.data ?? NO_PRODUCTS,
    liveMenu,
    menu: menus.find((m) => m.id === chosenId) ?? liveMenu ?? menus.at(0),
    selectMenu: (id: string) => {
      setChosenId(id)
      setSelectedMenuId(id)
    },
    isPending: queries.some((q) => q.isPending),
    error: queries.find((q) => q.isError && q.data === undefined)?.error ?? null,
    refetch: () => queries.forEach((q) => void q.refetch()),
  }
}

/** Muda um prato na hora e volta atrás se o banco recusar. */
export function useProductPatch(restaurantId: string) {
  const qc = useQueryClient()
  const key = ['products', restaurantId]
  const apply = (id: string, patch: ProductUpdate) =>
    qc.setQueryData<Product[]>(key, (list) => list?.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const { mutate } = useMutation({
    mutationFn: ({ product, patch }: { product: Product; patch: ProductUpdate }) => updateProduct(product.id, patch),
    onMutate: async ({ product, patch }) => {
      await qc.cancelQueries({ queryKey: key })
      apply(product.id, patch)
    },
    onError: (_err, { product, patch }) => {
      const before = Object.fromEntries(Object.keys(patch).map((k) => [k, product[k as keyof Product]]))
      apply(product.id, before)
      showToast(`Não deu para salvar ${product.name}. Verifique sua internet e tente de novo.`)
    },
  })
  return (product: Product, patch: ProductUpdate) => mutate({ product, patch })
}

/** Restaurante e visual como o visitante recebe: o que o plano não inclui fica desligado. */
export function asPublic(restaurant: Restaurant): { restaurant: MenuRestaurant; theme: RestaurantTheme } {
  const limits = getPlanLimits(restaurant)
  return {
    restaurant: { ...restaurant, orders_enabled: restaurant.orders_enabled && limits.allowOrders },
    theme: limits.allowCustomization ? parseRestaurantTheme(restaurant.theme) : DEFAULT_RESTAURANT_THEME,
  }
}
