import type { Category } from '@/types/database'
import { getSupabase, getSupabasePublic } from './supabase'

export async function fetchCategories(
  restaurantId: string,
  menuId?: string,
  opts?: { asPublicVisitor?: boolean },
): Promise<Category[]> {
  const supabase = opts?.asPublicVisitor ? getSupabasePublic() : getSupabase()
  let query = supabase
    .from('categories')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('position')
    .order('created_at')

  if (menuId) query = query.eq('menu_id', menuId)

  const { data, error } = await query

  if (error) throw error
  return (data ?? []) as Category[]
}

export async function createCategory(
  restaurantId: string,
  menuId: string,
  name: string,
): Promise<Category> {
  const { data, error } = await getSupabase().rpc('create_category', {
    p_restaurant_id: restaurantId,
    p_menu_id: menuId,
    p_name: name.trim(),
  })

  if (error) throw error
  return data as Category
}

export async function updateCategory(id: string, name: string): Promise<Category> {
  const { data, error } = await getSupabase()
    .from('categories')
    .update({ name: name.trim() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Category
}

export async function reorderCategories(restaurantId: string, ids: string[]): Promise<void> {
  const { error } = await getSupabase().rpc('reorder_categories', {
    p_restaurant_id: restaurantId,
    p_ids: ids,
  })
  if (error) throw error
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await getSupabase().from('categories').delete().eq('id', id)
  if (error) throw error
}
