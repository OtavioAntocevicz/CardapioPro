import { ORDERS_AVAILABLE } from '@/config/planLimits'
import acai from '@/assets/dishes/acai.webp'
import batata from '@/assets/dishes/batata.webp'
import brigadeiro from '@/assets/dishes/brigadeiro.webp'
import caipirinha from '@/assets/dishes/caipirinha.webp'
import chope from '@/assets/dishes/chope.webp'
import coxinha from '@/assets/dishes/coxinha.webp'
import croquete from '@/assets/dishes/croquete.webp'
import feijoada from '@/assets/dishes/feijoada.webp'
import moqueca from '@/assets/dishes/moqueca.webp'
import picanha from '@/assets/dishes/picanha.webp'
import torresmo from '@/assets/dishes/torresmo.webp'
import xbacon from '@/assets/dishes/xbacon.webp'
import type { MenuProduct, MenuSection } from '@/components/menu/sections'
import type { MenuRestaurant } from '@/components/menu/MenuView'
import type { ProductHighlightBadge } from '@/types/database'
import type { OpeningHours } from '@/utils/openingHours'

/** Restaurante de exemplo usado no site. Nome, endereço e telefones são inventados. */
export const DEMO_RESTAURANT: MenuRestaurant = {
  name: 'Boteco da Vila',
  address: 'Rua das Laranjeiras, 120, Vila Nova',
  whatsapp: '11999999999',
  phone: '1133334444',
  time_zone: 'America/Sao_Paulo',
  orders_enabled: ORDERS_AVAILABLE,
  delivery_enabled: true,
}

const all = { open: '00:00', close: '00:00' }
/** Aberto o dia todo, para o exemplo sempre aceitar pedido. */
export const DEMO_HOURS: OpeningHours = Array.from({ length: 7 }, () => [all])

export type DemoDish = MenuProduct & { category: string; is_available: boolean }

const dish = (
  id: string,
  name: string,
  description: string,
  price: number,
  category: string,
  image_url: string,
  highlight_badge: ProductHighlightBadge | null = null,
): DemoDish => ({ id, name, description, price, category, image_url, highlight_badge, is_available: true })

export const DEMO_DISHES: DemoDish[] = [
  dish('coxinha', 'Coxinha de frango', 'Seis unidades, com molho de pimenta', 29.9, 'Petiscos', coxinha, 'bestseller'),
  dish('croquete', 'Croquete de carne', 'Oito unidades, com maionese da casa', 34.9, 'Petiscos', croquete),
  dish('torresmo', 'Torresmo com limão', 'Porção para duas pessoas', 32, 'Petiscos', torresmo),
  dish('batata', 'Batata rústica', 'Com casca, alecrim e páprica', 26, 'Petiscos', batata),
  dish('feijoada', 'Feijoada completa', 'Arroz, couve, farofa, torresmo e laranja', 48.9, 'Pratos', feijoada, 'special'),
  dish('picanha', 'Picanha na chapa', 'Com cebola e alho assado, serve duas pessoas', 89.9, 'Pratos', picanha),
  dish('moqueca', 'Moqueca de camarão', 'Com pirão e coentro fresco', 64.9, 'Pratos', moqueca),
  dish('xbacon', 'X-bacon da casa', 'Dois hambúrgueres, cheddar e bacon', 36.9, 'Pratos', xbacon),
  dish('chope', 'Chope claro', 'Caneca de 300 ml', 11.5, 'Bebidas', chope),
  dish('caipirinha', 'Caipirinha de tangerina', 'Com pimenta dedo-de-moça', 22, 'Bebidas', caipirinha, 'new'),
  dish('brigadeiro', 'Brigadeiro', 'Feito no dia, a unidade', 6, 'Sobremesas', brigadeiro),
  dish('acai', 'Açaí com banana', 'Copo de 400 ml, com granola', 19.9, 'Sobremesas', acai),
]

export function demoSections(dishes: DemoDish[]): MenuSection[] {
  return [...new Set(DEMO_DISHES.map((d) => d.category))]
    .map((c) => ({ id: c, label: c, items: dishes.filter((d) => d.category === c && d.is_available) }))
    .filter((s) => s.items.length > 0)
}

/** Fotos com licença CC BY 2.0, que exige citar o autor. */
export const PHOTO_CREDITS: { dish: string; author: string; url: string }[] = [
  { dish: 'Coxinha', author: 'Carlos Varela', url: 'https://www.flickr.com/photos/c32/9099514185' },
  { dish: 'Croquete', author: 'Fábio Goveia', url: 'https://www.flickr.com/photos/fabiogoveia/' },
  { dish: 'Torresmo', author: 'Bruno Gola', url: 'https://www.flickr.com/photos/brunogola/4739950319' },
  { dish: 'Batata', author: 'Alonso Romero', url: 'https://www.flickr.com/photos/blooey/6947134161' },
  { dish: 'Picanha', author: 'Victoria Rachitzky Hoch', url: 'https://www.flickr.com/photos/viclic/398176977' },
  { dish: 'Feijoada', author: 'PortoBay Hotels & Resorts', url: 'https://www.flickr.com/photos/portobaytrade/' },
  {
    dish: 'Moqueca',
    author: 'Jennifer Woodard Maderazo',
    url: 'https://www.flickr.com/photos/jenniferwoodardmaderazo/2124448574',
  },
  { dish: 'X-bacon', author: 'Hungry Dudes', url: 'https://www.flickr.com/photos/twohungrydudes/5460240877' },
  { dish: 'Chope', author: 'Mark Hillary', url: 'https://www.flickr.com/photos/markhillary/' },
  { dish: 'Caipirinha', author: 'Christian Benseler', url: 'https://www.flickr.com/photos/chrisbenseler/8468213287' },
  { dish: 'Brigadeiro', author: 'Alexandre Hamada Possi', url: 'https://www.flickr.com/photos/grandexandi/3321035770/' },
  { dish: 'Açaí', author: 'keetr', url: 'https://www.flickr.com/photos/hellokitae/4321696285' },
]
