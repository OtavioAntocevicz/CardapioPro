import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { MoveButtons } from '@/components/ui/MoveButtons'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { getPlanLimits, limitMessage } from '@/config/planLimits'
import { useMyMenu } from '@/hooks/useMyMenu'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { createCategory, deleteCategory, reorderCategories, updateCategory } from '@/services/categories'
import { createMenu, deleteMenu, updateMenu } from '@/services/menus'
import { reorderProducts } from '@/services/products'
import { showToast } from '@/store/toastStore'
import type { Category, Menu, Product, Restaurant } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { move } from '@/utils/move'
import { slugify } from '@/utils/slug'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

const NONE = ''
type MyMenu = ReturnType<typeof useMyMenu>

/** Roda a gravação, avisa se falhar e sempre volta ao que está no banco. */
function useSave(restaurantId: string) {
  const qc = useQueryClient()
  return async (key: 'menus' | 'categories' | 'products', action: () => Promise<unknown>) => {
    try {
      await action()
      return true
    } catch (err) {
      showToast(limitMessage(errorMessage(err, 'Não deu para salvar. Tente de novo.')))
      return false
    } finally {
      await qc.invalidateQueries({ queryKey: [key, restaurantId] })
    }
  }
}

export function OrganizePage() {
  const restaurant = useMyRestaurant()
  const data = useMyMenu(restaurant.id)

  if (data.error) return <PageError error={data.error} onRetry={data.refetch} />
  if (data.isPending) return <PageLoading />

  return (
    <div className="bento">
      <header className="card flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-2.5">
          <Link to="/app" className="icon-btn" aria-label="Voltar ao cardápio">
            <ChevronLeft size={22} aria-hidden />
          </Link>
          <h1 className="text-[34px]">Organizar</h1>
        </div>
        <p className="text-muted">A ordem daqui é a ordem que o cliente vê.</p>
      </header>
      {data.menu ? (
        <>
          <Categories key={`c-${data.menu.id}`} restaurant={restaurant} menu={data.menu} data={data} />
          <Dishes key={`d-${data.menu.id}`} restaurantId={restaurant.id} menu={data.menu} data={data} />
        </>
      ) : null}
      <Menus restaurant={restaurant} data={data} />
    </div>
  )
}

function Categories({ restaurant, menu, data }: { restaurant: Restaurant; menu: Menu; data: MyMenu }) {
  const qc = useQueryClient()
  const save = useSave(restaurant.id)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const categories = data.categories.filter((c) => c.menu_id === menu.id)

  function setOrder(list: Category[]) {
    qc.setQueryData<Category[]>(['categories', restaurant.id], (old) => [
      ...(old ?? []).filter((c) => c.menu_id !== menu.id),
      ...list,
    ])
    void save('categories', () => reorderCategories(restaurant.id, list.map((c) => c.id)))
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    if (await save('categories', () => createCategory(restaurant.id, menu.id, name))) setName('')
    setBusy(false)
  }

  async function rename(category: Category, input: HTMLInputElement) {
    const next = input.value.trim()
    if (!next) input.value = category.name
    if (!next || next === category.name) return
    if (!(await save('categories', () => updateCategory(category.id, next)))) input.value = category.name
  }

  async function remove(category: Category, index: number) {
    const count = data.products.filter((p) => p.category_id === category.id).length
    if (count > 0) {
      showToast(`${category.name} tem ${count} ${count === 1 ? 'prato' : 'pratos'}. Mude a categoria deles antes.`)
      return
    }
    if (!(await save('categories', () => deleteCategory(category.id)))) return
    showToast(`Categoria ${category.name} excluída`, () =>
      void save('categories', async () => {
        const again = await createCategory(restaurant.id, menu.id, category.name)
        const ids = categories.filter((c) => c.id !== category.id).map((c) => c.id)
        ids.splice(index, 0, again.id)
        await reorderCategories(restaurant.id, ids)
      }),
    )
  }

  return (
    <section className="card [--c:5]">
      <h2>Categorias</h2>
      <p className="mb-3 mt-1 text-muted tabular-nums">
        {menu.name}, {categories.length} de {getPlanLimits(restaurant).maxCategoriesPerMenu}
      </p>
      <ul>
        {categories.map((c, i) => (
          <li key={c.id} className="flex items-center gap-1 py-1">
            <input
              key={c.name}
              className="control min-w-0 flex-1"
              aria-label={`Nome da categoria ${c.name}`}
              defaultValue={c.name}
              maxLength={60}
              onBlur={(e) => void rename(c, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
            />
            <MoveButtons
              name={c.name}
              isFirst={i === 0}
              isLast={i === categories.length - 1}
              onMove={(step) => setOrder(move(categories, i, step))}
            />
            <button type="button" className="icon-btn" aria-label={`Excluir ${c.name}`} onClick={() => void remove(c, i)}>
              <Trash2 size={19} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={(e) => void add(e)}>
        <input
          className="control min-w-0 flex-1"
          aria-label="Nova categoria"
          placeholder="Nova categoria"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" loading={busy}>
          Adicionar
        </Button>
      </form>
    </section>
  )
}

function Dishes({ restaurantId, menu, data }: { restaurantId: string; menu: Menu; data: MyMenu }) {
  const qc = useQueryClient()
  const save = useSave(restaurantId)
  const [chosen, setChosen] = useState<string | null>(null)
  const categories = data.categories.filter((c) => c.menu_id === menu.id)
  const ids = new Set(categories.map((c) => c.id))
  const inMenu = data.products.filter((p) => p.menu_id === menu.id)
  const isLoose = (p: Product) => !p.category_id || !ids.has(p.category_id)
  const hasLoose = inMenu.some(isLoose)
  const categoryId =
    chosen !== null && (ids.has(chosen) || (chosen === NONE && hasLoose)) ? chosen : (categories[0]?.id ?? NONE)
  const dishes = inMenu.filter((p) => (categoryId === NONE ? isLoose(p) : p.category_id === categoryId))

  function setOrder(list: Product[]) {
    const moved = new Set(list.map((p) => p.id))
    qc.setQueryData<Product[]>(['products', restaurantId], (old) => [
      ...(old ?? []).filter((p) => !moved.has(p.id)),
      ...list,
    ])
    void save('products', () => reorderProducts(restaurantId, list.map((p) => p.id)))
  }

  return (
    <section className="card [--c:4]">
      <h2 className="mb-3">Pratos</h2>
      <Select label="Categoria" value={categoryId} onChange={(e) => setChosen(e.target.value)}>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
        {hasLoose || categories.length === 0 ? <option value={NONE}>Sem categoria</option> : null}
      </Select>
      <ul className="mt-2">
        {dishes.map((p, i) => (
          <li key={p.id} className="flex items-center gap-1 py-1">
            <span className={`min-w-0 flex-1 font-semibold [overflow-wrap:anywhere] ${p.is_available ? '' : 'text-muted'}`}>
              {p.name}
            </span>
            <MoveButtons
              name={p.name}
              isFirst={i === 0}
              isLast={i === dishes.length - 1}
              onMove={(step) => setOrder(move(dishes, i, step))}
            />
          </li>
        ))}
      </ul>
      {dishes.length === 0 ? <p className="mt-3 text-muted">Nenhum prato nesta categoria.</p> : null}
    </section>
  )
}

function Menus({ restaurant, data }: { restaurant: Restaurant; data: MyMenu }) {
  const save = useSave(restaurant.id)
  const [name, setName] = useState('')
  const [renaming, setRenaming] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const max = getPlanLimits(restaurant).maxMenus
  const { menu } = data

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    const ok = await save('menus', action)
    setBusy(false)
    return ok
  }

  async function putLive(next: Menu) {
    const before = data.liveMenu
    if (!(await run(() => updateMenu(next.id, { is_active: true })))) return
    showToast(
      `${next.name} está no ar`,
      before && (() => void save('menus', () => updateMenu(before.id, { is_active: true }))),
    )
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const ok = await run(async () => {
      const created = await createMenu({
        restaurant_id: restaurant.id,
        name: trimmed,
        slug: slugify(trimmed) || crypto.randomUUID().slice(0, 8),
      })
      data.selectMenu(created.id)
    })
    if (ok) setName('')
  }

  return (
    <section className="card [--c:3]">
      <h2>Cardápios</h2>
      <p className="mb-3.5 mt-1 text-muted">Um fica no ar por vez.</p>
      <div className="grid gap-2">
        {data.menus.map((m) => (
          <button
            key={m.id}
            type="button"
            className="pick"
            aria-pressed={m.id === menu?.id}
            onClick={() => {
              data.selectMenu(m.id)
              setDeletingId(null)
              setRenaming('')
            }}
          >
            <strong className="block">{m.name}</strong>
            {m.is_active ? 'No ar' : 'Guardado'}
          </button>
        ))}
      </div>

      {menu ? (
        <div className="mt-4 grid gap-2" key={menu.id}>
          {menu.is_active ? null : (
            <Button variant="flame" loading={busy} onClick={() => void putLive(menu)}>
              Pôr {menu.name} no ar
            </Button>
          )}
          <form
            className="grid gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const next = renaming.trim()
              if (next && next !== menu.name) {
                void run(() => updateMenu(menu.id, { name: next })).then((ok) => ok && setRenaming(''))
              }
            }}
          >
            <input
              className="control"
              aria-label={`Novo nome para ${menu.name}`}
              placeholder={`Mudar o nome de ${menu.name}`}
              maxLength={60}
              value={renaming}
              onChange={(e) => setRenaming(e.target.value)}
            />
            {renaming.trim() ? (
              <Button type="submit" loading={busy}>
                Salvar nome
              </Button>
            ) : null}
          </form>
          {menu.is_active ? null : deletingId === menu.id ? (
            <div className="rounded-3xl bg-paper p-4">
              <p className="mb-3">
                <strong>Excluir {menu.name}?</strong> As categorias e os pratos dele também saem, e não dá para desfazer.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="light" onClick={() => setDeletingId(null)}>
                  Manter
                </Button>
                <Button
                  className="bg-danger"
                  loading={busy}
                  onClick={() =>
                    void run(() => deleteMenu(menu)).then(async (ok) => {
                      if (!ok) return
                      data.refetch()
                      showToast(`${menu.name} excluído`)
                    })
                  }
                >
                  Excluir
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="quiet" onClick={() => setDeletingId(menu.id)}>
              Excluir {menu.name}
            </Button>
          )}
        </div>
      ) : null}

      {data.menus.length < max ? (
        <form className="mt-5 grid gap-2" onSubmit={(e) => void add(e)}>
          <input
            className="control"
            aria-label="Nome do novo cardápio"
            placeholder="Novo, ex.: Almoço"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" variant="quiet" loading={busy}>
            Criar cardápio
          </Button>
        </form>
      ) : (
        <p className="mt-5 text-muted">
          Seu plano permite {max} {max === 1 ? 'cardápio' : 'cardápios'}.{' '}
          <Link to="/app/plano" className="text-link">
            Ver planos
          </Link>
        </p>
      )}
    </section>
  )
}
