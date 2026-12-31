import { ORDERS_AVAILABLE } from '@/config/planLimits'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase'
import { toDateInput } from '@/utils/date'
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

/**
 * Soma um acesso ao cardápio, uma vez por dia em cada aparelho. Não conta quem está com a conta
 * aberta no aparelho, que costuma ser o próprio restaurante conferindo.
 */
export function countMenuVisit(slug: string): void {
  try {
    if (Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k))) return
    const key = `cardapiopro:acesso:${slug}`
    const today = toDateInput(new Date())
    if (localStorage.getItem(key) === today) return
    localStorage.setItem(key, today)
  } catch {
    // Navegador sem armazenamento: conta assim mesmo.
  }
  void fetch(`${SUPABASE_URL}/rest/v1/rpc/count_menu_visit`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ p_slug: slug }),
    keepalive: true,
  }).catch(() => {})
}
