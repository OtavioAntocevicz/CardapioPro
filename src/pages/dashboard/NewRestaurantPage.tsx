import { Logo } from '@/components/Logo'
import { MenuView } from '@/components/menu/MenuView'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Phone } from '@/components/ui/Phone'
import { limitMessage } from '@/config/planLimits'
import { DEMO_DISHES, DEMO_HOURS, DEMO_RESTAURANT, demoSections } from '@/data/demo'
import { useLogout } from '@/hooks/useLogout'
import { createCategory } from '@/services/categories'
import { fetchMenus } from '@/services/menus'
import { createRestaurant } from '@/services/restaurants'
import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { errorMessage } from '@/utils/errors'
import { isValidSlug, slugify } from '@/utils/slug'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'

/** Cabem no limite de categorias do Free. */
const STARTER_CATEGORIES = ['Entradas', 'Pratos', 'Bebidas']
const sections = demoSections(DEMO_DISHES)

async function createWithCategories(input: { name: string; slug: string }) {
  const restaurant = await createRestaurant(input)
  try {
    const [menu] = await fetchMenus(restaurant.id)
    for (const name of STARTER_CATEGORIES) await createCategory(restaurant.id, menu.id, name)
  } catch (err) {
    // O restaurante já existe; as categorias são só um atalho e podem ser criadas no painel.
    console.warn('[CardápioPro] Categorias iniciais não criadas:', err)
  }
  return restaurant
}

/** Primeiro acesso: a conta ainda não tem restaurante. */
export function NewRestaurantPage() {
  const qc = useQueryClient()
  const logout = useLogout()
  const [name, setName] = useState('')
  const [typedSlug, setTypedSlug] = useState<string | null>(null)
  const [error, setError] = useState<{ field: 'name' | 'slug'; text: string } | null>(null)
  const slug = typedSlug ?? slugify(name)

  const create = useMutation({
    mutationFn: createWithCategories,
    onSuccess: (restaurant) => qc.setQueryData(['my-restaurant'], restaurant),
    onError: (err) => {
      const taken = (err as { code?: string }).code === '23505'
      setError({
        field: 'slug',
        text: taken
          ? 'Já existe um cardápio com este link. Tente outro, como o nome com o bairro.'
          : limitMessage(errorMessage(err, 'Não deu para criar. Tente de novo.')),
      })
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError({ field: 'name', text: 'Escreva o nome do restaurante.' })
    if (!isValidSlug(slug)) {
      return setError({ field: 'slug', text: 'Use de 2 a 80 letras sem acento, números e hífens.' })
    }
    setError(null)
    create.mutate({ name: name.trim(), slug })
  }

  return (
    <div className="wrap">
      <header className="flex min-h-[88px] items-center justify-between px-2">
        <Logo />
        <Button variant="light" onClick={() => void logout()}>
          Sair
        </Button>
      </header>
      <main className="bento">
        <section className="card p-[clamp(24px,5vw,64px)] [--c:7] sm:rounded-[40px]">
          <h1>Como se chama o seu restaurante?</h1>
          <p className="mb-7 mt-3 text-muted">O nome vira o link do cardápio. Dá para mudar depois.</p>
          <form onSubmit={submit} noValidate>
            <div className="grid gap-[18px]">
              <Input
                label="Nome do restaurante"
                placeholder="Ex.: Cantinho da Esquina"
                maxLength={80}
                autoComplete="organization"
                value={name}
                error={error?.field === 'name' ? error.text : null}
                onChange={(e) => {
                  setName(e.target.value)
                  setError(null)
                }}
              />
              <Input
                label="Final do link"
                placeholder="cantinho-da-esquina"
                maxLength={80}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={slug}
                error={error?.field === 'slug' ? error.text : null}
                onChange={(e) => {
                  setTypedSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))
                  setError(null)
                }}
              />
            </div>
            <p className="my-[22px] text-xl font-bold leading-[1.18] tracking-[-0.02em] [overflow-wrap:anywhere]">
              {window.location.host}/m/{slug || 'seu-restaurante'}
            </p>
            <Button type="submit" size="xl" loading={create.isPending}>
              Criar cardápio
            </Button>
          </form>
        </section>
        <section className="card card-ink hidden place-items-center [--c:5] sm:rounded-[40px] lg:grid">
          <Phone scale={0.72} label="Exemplo de cardápio pronto">
            <MenuView
              restaurant={{ ...DEMO_RESTAURANT, name: name.trim() || DEMO_RESTAURANT.name }}
              hours={DEMO_HOURS}
              theme={DEFAULT_RESTAURANT_THEME}
              sections={sections}
              preview
            />
          </Phone>
        </section>
      </main>
    </div>
  )
}
