import { OrderSheet } from '@/components/menu/OrderSheet'
import { QuantityControl } from '@/components/menu/QuantityControl'
import { RestaurantInfo } from '@/components/menu/RestaurantInfo'
import { useCart } from '@/hooks/useCart'
import { useNow } from '@/hooks/useNow'
import { formatPrice } from '@/utils/format'
import { clock, openStatus, parseOpeningHours } from '@/utils/openingHours'
import { orderTotal } from '@/utils/order'
import { MenuProductItem } from '@/components/theme/MenuProductItem'
import { PublicSocialFloat } from '@/components/theme/PublicSocialFloat'
import { ThemedMenuHeader } from '@/components/theme/ThemedMenuHeader'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Spinner } from '@/components/ui/Spinner'
import { fetchCategories } from '@/services/categories'
import { fetchMenus } from '@/services/menus'
import { fetchRestaurantBySlug } from '@/services/restaurants'
import { fetchProducts } from '@/services/products'
import { useThemeStore } from '@/store/themeStore'
import type { Product } from '@/types/database'
import {
  parseRestaurantTheme,
  resolveMenuTone,
  themeGapBlocks,
  themeGapList,
  type MenuTone,
} from '@/utils/menuTheme'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, LayoutGrid, List, Search, UtensilsCrossed, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

type MenuViewMode = 'blocks' | 'list'

type MenuSection = { id: string; label: string; items: Product[] }

/** Produtos sem categoria (ou de categoria removida). */
const UNCATEGORIZED = 'none'

export function PublicMenuPage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const isPreview = searchParams.get('preview') === '1'
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  /** Visitante sobrescreve blocos/lista; remontar a página (/mSlug) volta ao padrão do tema. */
  const [visitorViewPreference, setVisitorViewPreference] = useState<MenuViewMode | null>(null)
  const colorMode = useThemeStore((s) => s.theme)
  const [orderOpen, setOrderOpen] = useState(false)
  const now = useNow()
  const listTopRef = useRef<HTMLDivElement>(null)

  const restaurantQuery = useQuery({
    queryKey: ['public-restaurant', slug],
    queryFn: () => fetchRestaurantBySlug(slug!),
    enabled: Boolean(slug),
  })

  const restaurantId = restaurantQuery.data?.id
  const menusQuery = useQuery({
    queryKey: ['public-menus', restaurantId],
    queryFn: () => fetchMenus(restaurantId!, { asPublicVisitor: true }),
    enabled: Boolean(restaurantId),
  })
  const activeMenuId = (menusQuery.data ?? []).find((m) => m.is_active)?.id

  const categoriesQuery = useQuery({
    queryKey: ['public-categories', restaurantId, activeMenuId],
    queryFn: () => fetchCategories(restaurantId!, activeMenuId, { asPublicVisitor: true }),
    enabled: Boolean(restaurantId && activeMenuId),
  })

  const productsQuery = useQuery({
    queryKey: ['public-products', restaurantId, activeMenuId],
    queryFn: () => fetchProducts(restaurantId!, activeMenuId, { asPublicVisitor: true }),
    enabled: Boolean(restaurantId && activeMenuId),
  })

  const sections = useMemo((): MenuSection[] => {
    const products = (productsQuery.data ?? []).filter((p) => p.is_available)
    const categories = categoriesQuery.data ?? []
    const known = new Set(categories.map((c) => c.id))
    return [
      ...categories.map((c) => ({
        id: c.id,
        label: c.name,
        items: products.filter((p) => p.category_id === c.id),
      })),
      {
        id: UNCATEGORIZED,
        label: 'Outros',
        items: products.filter((p) => !p.category_id || !known.has(p.category_id)),
      },
    ].filter((s) => s.items.length > 0)
  }, [categoriesQuery.data, productsQuery.data])

  const availableProducts = useMemo(() => sections.flatMap((s) => s.items), [sections])
  const cart = useCart(slug ?? '', availableProducts)

  const restaurantName = restaurantQuery.data?.name
  useEffect(() => {
    if (!restaurantName) return
    const previous = document.title
    document.title = `${restaurantName} | Cardápio`
    return () => {
      document.title = previous
    }
  }, [restaurantName])

  const visibleSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sections
      .filter((s) => activeCategory === 'all' || s.id === activeCategory)
      .map((s) => ({
        ...s,
        items: q
          ? s.items.filter(
              (p) =>
                p.name.toLowerCase().includes(q) ||
                (p.description?.toLowerCase().includes(q) ?? false),
            )
          : s.items,
      }))
      .filter((s) => s.items.length > 0)
  }, [activeCategory, sections, searchQuery])

  const themeDefaultView = useMemo((): MenuViewMode => {
    const r = restaurantQuery.data
    if (!r) return 'blocks'
    const mt = parseRestaurantTheme(r.theme)
    if (!mt.enabled) return 'blocks'
    return mt.product_layout === 'cards' ? 'blocks' : 'list'
  }, [restaurantQuery.data])

  const viewMode = visitorViewPreference ?? themeDefaultView

  if (!slug) {
    return (
      <p className="p-6 text-center text-slate-500 dark:text-slate-400">Link inválido.</p>
    )
  }

  if (restaurantQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 dark:bg-slate-950">
        <Spinner />
      </div>
    )
  }

  if (restaurantQuery.isError || !restaurantQuery.data) {
    return (
      <div className="min-h-screen bg-slate-100 px-4 py-16 text-center dark:bg-slate-950">
        <UtensilsCrossed
          className="mx-auto h-12 w-12 text-slate-400 dark:text-slate-600"
          aria-hidden
        />
        <h1 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
          Cardápio não encontrado
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Confira o link ou tente novamente mais tarde.
        </p>
      </div>
    )
  }

  const restaurant = restaurantQuery.data
  const menuTheme = parseRestaurantTheme(restaurant.theme)
  const tone = resolveMenuTone(menuTheme, colorMode)
  const layoutLockedToList = menuTheme.enabled && menuTheme.product_layout === 'compact'
  const view: MenuViewMode = layoutLockedToList ? 'list' : viewMode
  const density = layoutLockedToList ? 'compact' : menuTheme.density
  const gap = view === 'blocks' ? themeGapBlocks(density) : themeGapList(density)

  const isLoading = menusQuery.isLoading || productsQuery.isLoading || categoriesQuery.isLoading
  const isError = menusQuery.isError || productsQuery.isError || categoriesQuery.isError
  const search = searchQuery.trim()
  const hours = parseOpeningHours(restaurant.opening_hours)
  const status = hours ? openStatus(hours, now, restaurant.time_zone) : null
  const itemCount = cart.lines.reduce((sum, l) => sum + l.quantity, 0)

  function selectCategory(id: string) {
    setActiveCategory(id)
    const top = listTopRef.current
    // A barra fica fixa: ao trocar no meio da lista, volta para o começo dela.
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView()
  }

  return (
    <div
      className={`min-h-screen ${itemCount > 0 ? 'pb-28' : 'pb-14'}`}
      style={{ backgroundColor: tone.background, color: tone.text, fontFamily: tone.bodyFont }}
    >
      {isPreview ? (
        <div className="bg-mustard-300 px-4 py-2 font-sans text-brand-950">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <p className="text-sm">Prévia: é assim que o cliente vê.</p>
            <Link
              to="/app"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Voltar ao painel
            </Link>
          </div>
        </div>
      ) : null}

      <header>
        {menuTheme.enabled ? (
          <ThemedMenuHeader theme={menuTheme} restaurantName={restaurant.name} />
        ) : (
          <div className="tile-wall px-4 pb-6 pt-14 text-white">
            <div className="mx-auto flex max-w-2xl items-end justify-between gap-4">
              <h1 className="min-w-0 text-4xl font-extrabold leading-none tracking-tight text-balance sm:text-5xl">
                {restaurant.name}
              </h1>
              <ThemeToggle className="shrink-0" />
            </div>
          </div>
        )}
      </header>

      <RestaurantInfo
        restaurant={restaurant}
        hours={hours}
        status={status}
        today={clock(now, restaurant.time_zone).weekday}
        tone={tone}
      />

      <div className="mx-auto max-w-2xl px-4 pt-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <label className="sr-only" htmlFor="menu-search">
              Buscar no cardápio
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60"
              aria-hidden
            />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar prato"
              className="h-11 w-full rounded-lg border pl-10 pr-10 text-base outline-none placeholder:text-current placeholder:opacity-60 focus:ring-2 [&::-webkit-search-cancel-button]:hidden"
              style={
                {
                  borderColor: tone.border,
                  backgroundColor: tone.cardBg,
                  '--tw-ring-color': tone.accent,
                } as CSSProperties
              }
            />
            {searchQuery ? (
              <button
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-2.5 opacity-70 hover:opacity-100"
                onClick={() => setSearchQuery('')}
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </div>
          {!layoutLockedToList ? (
            <ViewModeSwitch viewMode={view} onChange={setVisitorViewPreference} tone={tone} />
          ) : null}
        </div>
      </div>

      <div ref={listTopRef} />
      {sections.length > 1 ? (
        <nav
          className="sticky top-0 z-20 mt-2 border-b"
          style={{ backgroundColor: tone.background, borderColor: tone.border }}
          aria-label="Categorias"
        >
          <div className="mx-auto flex max-w-2xl gap-5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[{ id: 'all', label: 'Tudo' }, ...sections].map((c) => (
              <CategoryTab
                key={c.id}
                active={activeCategory === c.id}
                label={c.label}
                tone={tone}
                onClick={() => selectCategory(c.id)}
              />
            ))}
          </div>
        </nav>
      ) : null}

      <main className="mx-auto max-w-2xl px-4 pt-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : visibleSections.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-xl font-semibold" style={{ fontFamily: tone.headingFont }}>
              {isError
                ? 'Não foi possível carregar o cardápio'
                : search
                  ? `Nenhum prato com “${search}”`
                  : 'Cardápio em montagem'}
            </p>
            <p className="mx-auto mt-1 max-w-sm opacity-80">
              {isError
                ? 'Verifique sua conexão e recarregue a página.'
                : search
                  ? 'Tente outro nome ou veja todas as categorias.'
                  : 'Os pratos ainda não foram publicados. Peça o cardápio ao atendente.'}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {visibleSections.map((section) => (
              <section key={section.id} aria-label={section.label}>
                {activeCategory === 'all' ? (
                  <h2
                    className="mb-3 text-2xl font-bold tracking-tight"
                    style={{ fontFamily: tone.headingFont }}
                  >
                    {section.label}
                  </h2>
                ) : null}
                <ul className={`flex flex-col ${gap}`}>
                  {section.items.map((p, index) => (
                    <li key={p.id}>
                      <MenuProductItem
                        product={p}
                        view={view}
                        theme={menuTheme}
                        tone={tone}
                        index={index}
                        action={
                          restaurant.orders_enabled ? (
                            <QuantityControl
                              name={p.name}
                              quantity={cart.quantityOf(p.id)}
                              tone={tone}
                              onChange={(q) => cart.setQuantity(p.id, q)}
                            />
                          ) : null
                        }
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      {menuTheme.enabled && menuTheme.show_social_float ? (
        <PublicSocialFloat
          instagramUrl={menuTheme.social_instagram_url}
          facebookUrl={menuTheme.social_facebook_url}
        />
      ) : null}

      <footer className="mx-auto mt-14 max-w-2xl px-4 text-center text-sm opacity-70">
        Feito com CardápioPro
      </footer>

      {restaurant.orders_enabled && itemCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 p-3">
          <button
            type="button"
            className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-4 rounded-xl px-5 text-base font-bold shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            style={{ backgroundColor: tone.accent, color: tone.accentFg }}
            onClick={() => setOrderOpen(true)}
          >
            <span>
              Ver pedido ({itemCount} {itemCount === 1 ? 'item' : 'itens'})
            </span>
            <span className="tabular-nums">{formatPrice(orderTotal(cart.lines))}</span>
          </button>
        </div>
      ) : null}
      {orderOpen ? (
        <OrderSheet
          restaurant={restaurant}
          lines={cart.lines}
          status={status}
          onQuantity={cart.setQuantity}
          onClear={cart.clear}
          onClose={() => setOrderOpen(false)}
        />
      ) : null}
    </div>
  )
}

function ViewModeSwitch({
  viewMode,
  onChange,
  tone,
}: {
  viewMode: MenuViewMode
  onChange: (m: MenuViewMode) => void
  tone: MenuTone
}) {
  const options = [
    { id: 'blocks', label: 'Ver em blocos', icon: LayoutGrid },
    { id: 'list', label: 'Ver em lista', icon: List },
  ] as const
  return (
    <div
      className="flex h-11 shrink-0 overflow-hidden rounded-lg border"
      style={{ borderColor: tone.border, backgroundColor: tone.cardBg }}
      role="group"
      aria-label="Modo de visualização do cardápio"
    >
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          aria-pressed={viewMode === id}
          aria-label={label}
          title={label}
          className="flex w-11 items-center justify-center"
          style={viewMode === id ? { backgroundColor: tone.accent, color: tone.accentFg } : undefined}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  )
}

function CategoryTab({
  active,
  onClick,
  label,
  tone,
}: {
  active: boolean
  onClick: () => void
  label: string
  tone: MenuTone
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-12 shrink-0 border-b-[3px] text-base font-semibold ${active ? '' : 'opacity-75 hover:opacity-100'}`}
      style={{ borderColor: active ? tone.accent : 'transparent' }}
    >
      {label}
    </button>
  )
}
