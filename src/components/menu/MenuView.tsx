import '@/components/menu/menu.css'
import { MAX_QUANTITY, Quantity } from '@/components/menu/Quantity'
import type { MenuProduct, MenuSection } from '@/components/menu/sections'
import { Sheet } from '@/components/menu/Sheet'
import { useOrder } from '@/components/menu/useOrder'
import { useCart } from '@/hooks/useCart'
import { useNow } from '@/hooks/useNow'
import type { PublicRestaurant } from '@/types/database'
import type { RestaurantTheme } from '@/types/theme'
import { formatPrice } from '@/utils/format'
import { resolveMenuTone } from '@/utils/menuTheme'
import { clock, dayText, openStatus, WEEKDAYS, type OpeningHours } from '@/utils/openingHours'
import { orderTotal } from '@/utils/order'
import { formatPhone, whatsappUrl } from '@/utils/phone'
import { smallPhoto } from '@/utils/photo'
import { BADGE_LABELS } from '@/utils/productBadges'
import { normalizeHttpUrl } from '@/utils/socialUrl'
import { loadThemeFont } from '@/utils/themeFonts'
import { AtSign, Link2, MapPin, MessageCircle, Phone, Plus, Search, X } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'

export type MenuRestaurant = Pick<
  PublicRestaurant,
  'name' | 'address' | 'phone' | 'whatsapp' | 'time_zone' | 'orders_enabled' | 'delivery_enabled'
>

type MenuViewProps = {
  restaurant: MenuRestaurant
  hours: OpeningHours | null
  theme: RestaurantTheme
  sections: MenuSection[]
  /** Guarda o pedido na aba com esta chave. Sem ela, o pedido some ao recarregar. */
  cartKey?: string | null
  /** Prévia dentro de outra tela: não abre o WhatsApp nem usa os marcos da página. */
  preview?: boolean
  /** Mostrado no lugar da lista quando não há pratos. */
  empty?: ReactNode
}

/** Largura em que o pedido passa a ficar aberto ao lado. Igual à do menu.css. */
const WIDE = 900

function useIsWide(ref: RefObject<HTMLElement | null>): boolean {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= WIDE))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref])
  return wide
}

const matches = (p: MenuProduct, q: string) =>
  p.name.toLowerCase().includes(q) || (p.description?.toLowerCase().includes(q) ?? false)

export function MenuView({
  restaurant,
  hours,
  theme,
  sections,
  cartKey = null,
  preview = false,
  empty = 'Os pratos ainda não foram publicados. Peça o cardápio ao atendente.',
}: MenuViewProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLElement>(null)
  const wide = useIsWide(rootRef)
  const now = useNow()
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<'order' | 'info' | { product: string } | null>(null)

  const products = useMemo(() => sections.flatMap((s) => s.items), [sections])
  const cart = useCart(cartKey, products)
  const status = hours ? openStatus(hours, now, restaurant.time_zone) : null
  const order = useOrder({ restaurant, products, cart, status, preview })

  const tone = resolveMenuTone(theme)
  const font = theme.enabled ? theme.heading_font_family : 'rethink'
  useEffect(() => loadThemeFont(font), [font])
  const cover = theme.enabled ? theme.header_cover : 'none'
  const logo = theme.enabled && theme.header_display === 'logo' ? theme.logo_url : null
  const layout = theme.enabled ? theme.product_layout : 'list'
  const orders = restaurant.orders_enabled
  const count = cart.lines.reduce((sum, l) => sum + l.quantity, 0)

  const selected = sections.some((s) => s.id === category) ? category : 'all'
  const q = query.trim().toLowerCase()
  const visible = sections
    .filter((s) => selected === 'all' || s.id === selected)
    .map((s) => ({ ...s, items: q ? s.items.filter((p) => matches(p, q)) : s.items }))
    .filter((s) => s.items.length > 0)

  // Fotos que já aparecem ao abrir: carregam sem esperar a tela ser montada.
  const first = new Set(preview ? [] : visible.flatMap((s) => s.items).slice(0, 4).map((p) => p.id))

  const seen = typeof open === 'object' && open ? products.find((p) => p.id === open.product) : undefined
  // No computador o pedido já está ao lado, então não abre por cima.
  const modal = open === 'info' || (open === 'order' && !wide) || Boolean(seen)
  const close = () => setOpen(null)

  const Title = preview ? 'p' : 'h1'
  const List = preview ? 'div' : 'main'
  const photoOf = (items: MenuProduct[]) => items.find((p) => p.image_url)?.image_url
  const { address, phone, whatsapp } = restaurant
  const instagram = theme.enabled && theme.show_social_float ? theme.social_instagram_url : ''
  const facebook = theme.enabled && theme.show_social_float ? theme.social_facebook_url : ''
  const hasInfo = Boolean(address || phone || whatsapp || hours || instagram || facebook)
  const today = clock(now, restaurant.time_zone).weekday

  return (
    <div
      ref={rootRef}
      className={`menu ${orders ? 'menu-with-order' : ''} ${sections.length > 1 ? '' : 'menu-norail'}`}
      style={
        {
          '--page': tone.background,
          '--on-page': tone.onBackground,
          '--surface': tone.surface,
          '--text': tone.text,
          '--muted': tone.muted,
          '--accent': tone.accent,
          '--accent-fg': tone.accentFg,
          '--accent-shade': tone.accentShade,
          '--heading': tone.headingFont,
        } as CSSProperties
      }
    >
      <div className="menu-grid" inert={modal}>
        <header className={`menu-top ${cover === 'none' ? '' : 'menu-has-cover'}`}>
          {cover === 'none' ? null : (
            <div className={`menu-cover cover-${cover}`}>
              {cover === 'photo' ? <img src={theme.header_banner_url ?? ''} alt="" fetchPriority="high" /> : null}
            </div>
          )}
          <div className="menu-top-row">
            <div className="menu-brand">
              {logo ? <img className="menu-logo" src={logo} alt="" /> : null}
              <div className="min-w-0">
                <Title className="menu-title">{restaurant.name}</Title>
                {status ? <p>{status.text}</p> : null}
              </div>
            </div>
            {hasInfo ? (
              <button
                type="button"
                className="menu-round"
                aria-label="Endereço, contato e horário"
                onClick={() => setOpen('info')}
              >
                <MapPin size={21} aria-hidden />
              </button>
            ) : null}
          </div>
          <div className="menu-search">
            <Search size={20} aria-hidden />
            <input
              type="search"
              aria-label="Buscar prato"
              placeholder="O que você quer comer?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query ? (
              <button type="button" aria-label="Limpar busca" onClick={() => setQuery('')}>
                <X size={18} aria-hidden />
              </button>
            ) : null}
          </div>
        </header>

        {sections.length > 1 ? (
          <nav className="menu-rail" aria-label="Categorias">
            {[{ id: 'all', label: 'Tudo', items: products }, ...sections].map((s) => {
              const photo = layout === 'text' ? null : photoOf(s.items)
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={selected === s.id}
                  onClick={() => {
                    setCategory(s.id)
                    listRef.current?.scrollTo?.({ top: 0 })
                  }}
                >
                  {photo ? <img src={smallPhoto(photo)} alt="" /> : null}
                  {s.label}
                </button>
              )
            })}
          </nav>
        ) : null}

        <List ref={listRef as RefObject<HTMLDivElement>} className={`menu-list menu-layout-${layout}`}>
          {visible.map((s) => (
            <section key={s.id} aria-label={s.label}>
              <h2>{s.label}</h2>
              <div className="menu-items">
                {s.items.map((p) => (
                  <Dish
                    key={p.id}
                    product={p}
                    layout={layout}
                    loading={first.has(p.id) ? 'eager' : 'lazy'}
                    showBadge={!theme.enabled || theme.show_product_badges}
                    orders={orders}
                    quantity={cart.quantityOf(p.id)}
                    onQuantity={(n) => cart.setQuantity(p.id, n)}
                    onSee={() => setOpen({ product: p.id })}
                  />
                ))}
              </div>
            </section>
          ))}
          {visible.length === 0 ? (
            products.length > 0 ? (
              <p>Nenhum prato com “{query.trim()}”. Tente outra palavra.</p>
            ) : (
              <div className="menu-empty">{empty}</div>
            )
          ) : null}
          <p className="menu-credit">Feito com CardápioPro</p>
        </List>

        {orders && wide ? (
          <section className="menu-sheet menu-aside" aria-label="Seu pedido">
            <header className="menu-sheet-head">
              <h2>Seu pedido</h2>
            </header>
            <div className="menu-sheet-body">{order.body}</div>
            {order.footer ? <footer className="menu-sheet-foot">{order.footer}</footer> : null}
          </section>
        ) : null}
      </div>

      {orders && count > 0 && !wide ? (
        <button type="button" className="menu-bar" inert={modal} onClick={() => setOpen('order')}>
          <i className="tabular-nums">{count}</i>
          <span>Ver pedido</span>
          <span className="tabular-nums">{formatPrice(orderTotal(cart.lines))}</span>
        </button>
      ) : null}

      {open === 'order' && !wide ? (
        <Sheet title="Seu pedido" closeLabel="Fechar pedido" onClose={close} footer={order.footer}>
          {order.body}
        </Sheet>
      ) : null}

      {open === 'info' ? (
        <Sheet title={restaurant.name} onClose={close}>
          {address ? (
            <Contact
              icon={<MapPin size={20} aria-hidden />}
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
            >
              {address}
            </Contact>
          ) : null}
          {whatsapp ? (
            <Contact icon={<MessageCircle size={20} aria-hidden />} href={whatsappUrl(whatsapp)}>
              <span className="sr-only">WhatsApp </span>
              {formatPhone(whatsapp)}
            </Contact>
          ) : null}
          {phone && phone !== whatsapp ? (
            <Contact icon={<Phone size={20} aria-hidden />} href={`tel:+55${phone}`}>
              <span className="sr-only">Telefone </span>
              {formatPhone(phone)}
            </Contact>
          ) : null}
          {instagram ? (
            <Contact icon={<AtSign size={20} aria-hidden />} href={normalizeHttpUrl(instagram)}>
              Instagram
            </Contact>
          ) : null}
          {facebook ? (
            <Contact icon={<Link2 size={20} aria-hidden />} href={normalizeHttpUrl(facebook)}>
              Facebook
            </Contact>
          ) : null}
          {hours ? (
            <table className="menu-hours">
              <caption className="sr-only">Horário de funcionamento</caption>
              <tbody>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <tr key={d} className={d === today ? 'menu-today' : undefined}>
                    <th scope="row">{WEEKDAYS[d]}</th>
                    <td className="tabular-nums">{dayText(hours[d])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </Sheet>
      ) : null}

      {seen ? (
        <Sheet
          title={sections.find((s) => s.items.includes(seen))?.label ?? 'Prato'}
          onClose={close}
          footer={
            <>
              <p>
                <span>Preço</span>
                <strong className="tabular-nums">{formatPrice(Number(seen.price))}</strong>
              </p>
              {orders ? (
                <button
                  type="button"
                  className="menu-go"
                  onClick={() => {
                    cart.setQuantity(seen.id, Math.min(MAX_QUANTITY, cart.quantityOf(seen.id) + 1))
                    close()
                  }}
                >
                  <Plus size={20} strokeWidth={2.6} aria-hidden />
                  Adicionar
                </button>
              ) : null}
            </>
          }
        >
          {seen.image_url ? <img className="menu-photo" src={seen.image_url} alt={`Foto de ${seen.name}`} /> : null}
          <h3>{seen.name}</h3>
          {seen.description ? <p className="menu-note whitespace-pre-line">{seen.description}</p> : null}
        </Sheet>
      ) : null}
    </div>
  )
}

function Contact({ icon, href, children }: { icon: ReactNode; href: string; children: ReactNode }) {
  const external = href.startsWith('http')
  return (
    <a
      className="menu-contact"
      href={href}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
    >
      {icon}
      <span>{children}</span>
    </a>
  )
}

type DishProps = {
  product: MenuProduct
  layout: RestaurantTheme['product_layout']
  loading: 'eager' | 'lazy'
  showBadge: boolean
  orders: boolean
  quantity: number
  onQuantity: (quantity: number) => void
  onSee: () => void
}

function Dish({ product: p, layout, loading, showBadge, orders, quantity, onQuantity, onSee }: DishProps) {
  return (
    <article className="menu-dish">
      {p.image_url && layout === 'cards' ? (
        <div className="menu-dish-photo">
          <img src={p.image_url} alt="" loading={loading} />
        </div>
      ) : null}
      <div>
        {showBadge && p.highlight_badge ? <span className="menu-badge">{BADGE_LABELS[p.highlight_badge]}</span> : null}
        <h3>
          <button type="button" className="menu-dish-text" onClick={onSee}>
            {p.name}
          </button>
        </h3>
        {p.description ? <p className="menu-dish-desc">{p.description}</p> : null}
        <p className="menu-dish-price tabular-nums">{formatPrice(Number(p.price))}</p>
      </div>
      <div className={`menu-dish-side ${orders ? '' : 'menu-noorder'}`}>
        {p.image_url && layout === 'list' ? <img src={smallPhoto(p.image_url)} alt="" loading={loading} /> : null}
        {!orders ? null : quantity > 0 ? (
          <Quantity name={p.name} quantity={quantity} onChange={onQuantity} />
        ) : (
          <button type="button" className="menu-add" aria-label={`Adicionar ${p.name}`} onClick={() => onQuantity(1)}>
            <Plus size={21} strokeWidth={2.6} aria-hidden />
          </button>
        )}
      </div>
    </article>
  )
}
