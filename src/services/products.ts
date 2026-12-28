import type { Product, ProductInsert, ProductUpdate } from '@/types/database'
import { removeImages, uploadImage } from './storage'
import { getSupabase, getSupabasePublic } from './supabase'

export async function fetchProducts(
  restaurantId: string,
  menuId?: string,
  opts?: { asPublicVisitor?: boolean },
): Promise<Product[]> {
  const supabase = opts?.asPublicVisitor ? getSupabasePublic() : getSupabase()
  let query = supabase
    .from('products')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('position')
    .order('created_at')

  if (menuId) query = query.eq('menu_id', menuId)

  const { data, error } = await query

  if (error) throw error
  return (data ?? []) as Product[]
}

export function uploadProductImage(restaurantId: string, file: File): Promise<string> {
  return uploadImage(restaurantId, file, { maxSize: 1200 })
}

export async function createProduct(row: ProductInsert): Promise<Product> {
  const { data, error } = await getSupabase().rpc('create_product', {
    p_restaurant_id: row.restaurant_id,
    p_menu_id: row.menu_id,
    p_category_id: row.category_id,
    p_name: row.name,
    p_description: row.description,
    p_price: row.price,
    p_image_url: row.image_url,
    p_is_available: row.is_available,
    p_highlight_badge: row.highlight_badge ?? null,
  })

  if (error) throw error
  return data as Product
}

export async function updateProduct(
  id: string,
  patch: ProductUpdate,
): Promise<Product> {
  const { data, error } = await getSupabase()
    .from('products')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Product
}

export async function reorderProducts(restaurantId: string, ids: string[]): Promise<void> {
  const { error } = await getSupabase().rpc('reorder_products', {
    p_restaurant_id: restaurantId,
    p_ids: ids,
  })
  if (error) throw error
}

export async function deleteProduct(product: Pick<Product, 'id' | 'image_url'>): Promise<void> {
  const { error } = await getSupabase().from('products').delete().eq('id', product.id)
  if (error) throw error
  await removeImages([product.image_url])
}
