import { DishDrawer } from '@/components/dish/DishDrawer'
import { DishRow } from '@/components/dish/DishRow'
import { MenuView } from '@/components/menu/MenuView'
import { menuSections } from '@/components/menu/sections'
import { PlanNotice } from '@/components/PlanNotice'
import { QrPattern } from '@/components/QrPattern'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Meter } from '@/components/ui/Meter'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { Phone } from '@/components/ui/Phone'
import { Segmented } from '@/components/ui/Segmented'
import { effectivePlan, getPlanLimits } from '@/config/planLimits'
import { PLAN_MARKETING } from '@/data/plans'
import { asPublic, useMyMenu, useProductPatch } from '@/hooks/useMyMenu'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { showToast } from '@/store/toastStore'
import type { Product, Restaurant } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { formatPrice } from '@/utils/format'
import { downloadMenuQrPng } from '@/utils/menuQr'
import { parseOpeningHours } from '@/utils/openingHours'
import { Link2, ListOrdered, Lock, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const UNCATEGORIZED = 'none'
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function MenuPage() {
  const restaurant = useMyRestaurant()
  const data = useMyMenu(restaurant.id)
  const patchProduct = useProductPatch(restaurant.id)
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState('all')
  const [draft, setDraft] = useState<{ id: string; price: number } | null>(null)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)

  const { menu, liveMenu, products, categories } = data
  const liveSections = useMemo(
    () =>
      menuSections(
        categories.filter((c) => c.menu_id === liveMenu?.id),
        products
          .filter((p) => p.menu_id === liveMenu?.id)
          .map((p) => (p.id === draft?.id ? { ...p, price: draft.price } : p)),
      ),
    [categories, products, liveMenu?.id, draft],
  )
  const preview = useMemo(() => asPublic(restaurant), [restaurant])
  const hours = useMemo(() => parseOpeningHours(restaurant.opening_hours), [restaurant.opening_hours])

  if (data.error) return <PageError error={data.error} onRetry={data.refetch} />
  if (data.isPending) return <PageLoading />

  const menuCategories = categories.filter((c) => c.menu_id === menu?.id)
  const names = new Map(menuCategories.map((c) => [c.id, c.name]))
  const rank = new Map(menuCategories.map((c, i) => [c.id, i]))
  const categoryOf = (p: Product) => (p.category_id && names.has(p.category_id) ? p.category_id : UNCATEGORIZED)
  // A mesma ordem do cardápio público: por categoria e, por último, os sem categoria.
  const dishes = products
    .filter((p) => p.menu_id === menu?.id)
    .sort((a, b) => (rank.get(categoryOf(a)) ?? rank.size) - (rank.get(categoryOf(b)) ?? rank.size))

  const filters = [
    { id: 'all', label: 'Tudo' },
    ...menuCategories.map((c) => ({ id: c.id, label: c.name })),
    ...(dishes.some((p) => categoryOf(p) === UNCATEGORIZED) ? [{ id: UNCATEGORIZED, label: 'Sem categoria' }] : []),
  ]
  const filter = filters.some((f) => f.id === categoryId) ? categoryId : 'all'
  const q = query.trim().toLowerCase()
  const shown = dishes.filter(
    (p) => (filter === 'all' || categoryOf(p) === filter) && (!q || p.name.toLowerCase().includes(q)),
  )
  const on = dishes.filter((p) => p.is_available).length
  const off = dishes.length - on

  function setAvailable(p: Product, is_available: boolean) {
    patchProduct(p, { is_available })
    showToast(`${p.name} ${is_available ? 'voltou ao cardápio' : 'saiu do cardápio'}`, () =>
      patchProduct({ ...p, is_available }, { is_available: !is_available }),
    )
  }

  function setPrice(p: Product, price: number) {
    patchProduct(p, { price })
    showToast(`${p.name} agora custa ${formatPrice(price)}`, () => patchProduct({ ...p, price }, { price: p.price }))
  }

  return (
    <>
      <PlanNotice restaurant={restaurant} />
      <div className="bento">
        <section className="card [--c:8]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1>{dishes.length === 0 ? 'Seu cardápio' : plural(on, 'prato no ar', 'pratos no ar')}</h1>
              {menu && !menu.is_active ? (
                <p className="mt-1.5 text-muted">{menu.name} não é o cardápio que o cliente vê agora.</p>
              ) : off > 0 ? (
                <p className="mt-1.5 text-muted">{plural(off, 'desligado', 'desligados')}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/app/organizar" className={buttonClass('quiet')}>
                <ListOrdered size={19} aria-hidden />
                Organizar
              </Link>
              <Button onClick={() => setEditing('new')} disabled={!menu}>
                <Plus size={20} strokeWidth={2.6} aria-hidden />
                Novo prato
              </Button>
            </div>
          </div>

          {data.menus.length > 1 && menu ? (
            <Segmented
              label="Cardápio"
              className="segmented mt-[18px]"
              options={data.menus.map((m) => ({ id: m.id, label: m.is_active ? `${m.name}, no ar` : m.name }))}
              value={menu.id}
              onChange={data.selectMenu}
            />
          ) : null}

          {dishes.length === 0 ? (
            <div className="max-w-[46ch] pb-[30px] pt-11">
              <h2 className="text-[30px]">
                {menu ? 'Cadastre o primeiro prato' : 'Este restaurante não tem cardápio'}
              </h2>
              <p className="mb-5 mt-2.5 text-muted">
                {menu
                  ? 'Nome e preço bastam. Ele entra no ar na hora, e a foto pode vir depois.'
                  : 'Crie um em Organizar para começar a cadastrar pratos.'}
              </p>
              {menu ? (
                <Button variant="flame" size="xl" onClick={() => setEditing('new')}>
                  <Plus size={20} strokeWidth={2.6} aria-hidden />
                  Cadastrar prato
                </Button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="searchbar mb-2 mt-5">
                <Search size={22} strokeWidth={2.4} aria-hidden />
                <input
                  type="search"
                  aria-label="Buscar prato"
                  placeholder="Buscar prato"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              {filters.length > 1 ? (
                <Segmented label="Categorias" className="chips" options={filters} value={filter} onChange={setCategoryId} />
              ) : null}
              {shown.map((p) => (
                <DishRow
                  key={p.id}
                  dish={{ ...p, price: Number(p.price) }}
                  detail={names.get(p.category_id ?? '') ?? 'Sem categoria'}
                  onEdit={() => setEditing(p)}
                  onPreviewPrice={(price) => setDraft(price === null ? null : { id: p.id, price })}
                  onPrice={(price) => setPrice(p, price)}
                  onAvailable={(available) => setAvailable(p, available)}
                />
              ))}
              {shown.length === 0 ? (
                <p className="py-4 text-muted">Nenhum prato aqui. Mude a busca ou a categoria.</p>
              ) : null}
            </>
          )}
        </section>

        <div className="stack [--c:4]">
          <LinkCard slug={restaurant.slug} />
          <section className="card card-ink flex flex-col items-center gap-4 max-[960px]:hidden">
            <h2>Como o cliente vê agora</h2>
            <Phone scale={0.6} label="Prévia do cardápio">
              <MenuView {...preview} hours={hours} sections={liveSections} preview empty="Os pratos aparecem aqui assim que forem cadastrados." />
            </Phone>
          </section>
          <PrintCard restaurant={restaurant} sections={liveSections.length} data={data} />
          <UsageCard restaurant={restaurant} count={products.length} />
        </div>
      </div>

      {editing && menu ? (
        <DishDrawer
          restaurantId={restaurant.id}
          menuId={menu.id}
          categories={menuCategories}
          dish={editing === 'new' ? null : editing}
          initialCategoryId={names.has(filter) ? filter : null}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  )
}

function LinkCard({ slug }: { slug: string }) {
  const url = `${window.location.origin}/m/${slug}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      showToast('Link copiado')
    } catch {
      showToast('Não deu para copiar. Selecione o link e copie à mão.')
    }
  }

  return (
    <section className="card card-flame">
      <h2>Seu link</h2>
      <p className="mb-[18px] mt-2 select-all text-xl font-bold leading-[1.18] tracking-[-0.02em] [overflow-wrap:anywhere]">
        {window.location.host}/<wbr />m/{slug}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void copy()}>
          <Link2 size={18} strokeWidth={2.4} aria-hidden />
          Copiar link
        </Button>
        <Link to={`/m/${slug}?preview=1`} className={buttonClass('light')}>
          Ver como cliente
        </Link>
      </div>
    </section>
  )
}

type PrintCardProps = { restaurant: Restaurant; sections: number; data: ReturnType<typeof useMyMenu> }

function PrintCard({ restaurant, sections, data }: PrintCardProps) {
  const allowQr = getPlanLimits(restaurant).allowQrCode
  const url = `${window.location.origin}/m/${restaurant.slug}`
  const [photos, setPhotos] = useState(true)
  const [busy, setBusy] = useState(false)

  async function getQr() {
    try {
      await downloadMenuQrPng(url, `qrcode-cardapio-${restaurant.slug}`)
    } catch (err) {
      showToast(errorMessage(err, 'Não deu para gerar o QR Code.'))
    }
  }

  async function getPdf() {
    setBusy(true)
    try {
      const { downloadMenuPdf } = await import('@/utils/menuPdf')
      const live = data.liveMenu?.id
      await downloadMenuPdf({
        restaurantName: restaurant.name,
        categories: data.categories.filter((c) => c.menu_id === live),
        products: data.products.filter((p) => p.menu_id === live),
        includePhotos: photos,
        fileBaseName: `cardapio-${restaurant.slug}`,
      })
    } catch (err) {
      showToast(errorMessage(err, 'Não deu para gerar o PDF.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <h2>Para as mesas</h2>
      <div className="mt-4 grid grid-cols-[116px_minmax(0,1fr)] items-center gap-[18px]">
        <div className="relative">
          <QrPattern value={url} label={allowQr ? 'QR Code do seu cardápio' : 'QR Code disponível no Pro'} />
          {allowQr ? null : (
            <span className="absolute inset-0 grid place-items-center bg-white/95">
              <Lock size={30} aria-hidden />
            </span>
          )}
        </div>
        <div className="grid gap-2">
          {allowQr ? (
            <Button variant="quiet" className="px-3" onClick={() => void getQr()}>
              Baixar QR Code
            </Button>
          ) : (
            <Link to="/app/plano" className={buttonClass('flame', 'px-3')}>
              QR Code no Pro
            </Link>
          )}
          <Button variant="quiet" className="px-3" loading={busy} disabled={sections === 0} onClick={() => void getPdf()}>
            Baixar PDF
          </Button>
        </div>
      </div>
      <label className="mt-3.5 flex min-h-11 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="size-[22px] accent-ink"
          checked={photos}
          onChange={(e) => setPhotos(e.target.checked)}
        />
        Fotos no PDF
      </label>
    </section>
  )
}

function UsageCard({ restaurant, count }: { restaurant: Restaurant; count: number }) {
  const max = getPlanLimits(restaurant).maxProducts
  return (
    <section className="card">
      <h2>Plano {PLAN_MARKETING[effectivePlan(restaurant)].name}</h2>
      <p className="big mt-4 tabular-nums">
        {count} <small>de {max} pratos</small>
      </p>
      <Meter label="Pratos cadastrados" value={count} max={max} />
      {count >= max * 0.8 ? (
        <Link to="/app/plano" className={buttonClass('quiet', 'mt-4')}>
          Ver planos
        </Link>
      ) : null}
    </section>
  )
}
