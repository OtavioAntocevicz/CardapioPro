import type { PublicRestaurant, Restaurant, RestaurantContact } from '@/types/database'
import type { RestaurantTheme } from '@/types/theme'
import { parseRestaurantTheme } from '@/utils/menuTheme'
import { removeImages, uploadImage } from './storage'
import { getSupabase, getSupabasePublic } from './supabase'

export async function fetchMyRestaurant(): Promise<Restaurant | null> {
  const { data: userData, error: userError } = await getSupabase().auth.getUser()
  if (userError) throw userError
  const userId = userData.user?.id
  if (!userId) return null

  const { data, error } = await getSupabase()
    .from('restaurants')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return (data as Restaurant | undefined) ?? null
}

/** Só os dados públicos. Visual e pedidos vêm desligados quando o plano pago venceu. */
export async function fetchRestaurantBySlug(slug: string): Promise<PublicRestaurant | null> {
  const { data, error } = await getSupabasePublic().rpc('public_restaurant', { p_slug: slug })
  if (error) throw error
  return data as PublicRestaurant | null
}

/** Limite do plano, plano herdado e cardápio "Principal" são resolvidos no banco. */
export async function createRestaurant(input: {
  name: string
  slug: string
}): Promise<Restaurant> {
  const { data, error } = await getSupabase().rpc('create_restaurant', {
    p_name: input.name.trim(),
    p_slug: input.slug.trim().toLowerCase(),
  })

  if (error) throw error
  return data as Restaurant
}

export async function updateMyRestaurant(input: {
  name: string
  slug: string
}): Promise<Restaurant> {
  const existing = await fetchMyRestaurant()
  if (!existing) throw new Error('Restaurante não encontrado')

  const slug = input.slug.trim().toLowerCase()
  const { data, error } = await getSupabase()
    .from('restaurants')
    .update({
      name: input.name.trim(),
      slug,
    })
    .eq('id', existing.id)
    .select()
    .single()

  if (error) throw error
  return data as Restaurant
}

export async function updateMyRestaurantTheme(theme: RestaurantTheme): Promise<Restaurant> {
  const existing = await fetchMyRestaurant()
  if (!existing) throw new Error('Restaurante não encontrado')

  const { data, error } = await getSupabase()
    .from('restaurants')
    .update({ theme })
    .eq('id', existing.id)
    .select()
    .single()

  if (error) throw error
  const previous = parseRestaurantTheme(existing.theme)
  await removeImages(
    [previous.logo_url, previous.header_banner_url].filter(
      (url) => url !== theme.logo_url && url !== theme.header_banner_url,
    ),
  )
  return data as Restaurant
}

export async function updateMyRestaurantContact(
  id: string,
  contact: RestaurantContact,
): Promise<void> {
  const { error } = await getSupabase().from('restaurants').update(contact).eq('id', id)
  if (error) throw error
}

export function uploadRestaurantLogo(restaurantId: string, file: File): Promise<string> {
  return uploadImage(`${restaurantId}/branding`, file, { maxSize: 600, transparent: true })
}

/** Banner de capa do cabeçalho público. */
export function uploadRestaurantBanner(restaurantId: string, file: File): Promise<string> {
  return uploadImage(`${restaurantId}/branding`, file, { maxSize: 1600 })
}
