import { ORDERS_AVAILABLE } from '@/config/planLimits'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase'
import type { Category, Product, PublicRestaurant } from '@/types/database'

export type PublicMenu = {
  /** Só os dados públicos. Visual e pedidos vêm desligados quando o plano pago venceu. */
  restaurant: PublicRestaurant
  categories: Pick<Category, 'id' | 'name'>[]
  products: Pick<
    Product,
    'id' | 'category_id' | 'name' | 'description' | 'price' | 'image_url' | 'highlight_badge' | 'is_available'
  >[]
}

declare global {
  interface Window {
    /** Pedido que o `index.html` faz antes de o site carregar. */
    earlyMenu?: { slug: string; response: Promise<Response> }
  }
}

/** A chave vai no endereço para o navegador não precisar de uma consulta CORS antes. */
function requestMenu(slug: string): Promise<Response> {
  const query = new URLSearchParams({ p_slug: slug, apikey: SUPABASE_ANON_KEY })
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/public_menu?${query}`)
}

export async function fetchPublicMenu(slug: string): Promise<PublicMenu | null> {
  const early = window.earlyMenu
  // Vale uma vez: nova tentativa ou atualização busca de novo.
  delete window.earlyMenu
  const res = await (early?.slug === slug ? early.response : requestMenu(slug))
  if (!res.ok) throw new Error(`Cardápio: o Supabase respondeu ${res.status}`)
  const menu = (await res.json()) as PublicMenu | null
  return (
    menu && {
      ...menu,
      restaurant: { ...menu.restaurant, orders_enabled: menu.restaurant.orders_enabled && ORDERS_AVAILABLE },
    }
  )
}
