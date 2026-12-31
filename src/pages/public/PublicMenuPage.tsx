import { MenuView } from '@/components/menu/MenuView'
import { menuSections } from '@/components/menu/sections'
import { Logo } from '@/components/Logo'
import { Spinner } from '@/components/ui/Spinner'
import { countMenuVisit, fetchPublicMenu } from '@/services/publicMenu'
import { parseRestaurantTheme } from '@/utils/menuTheme'
import { parseOpeningHours } from '@/utils/openingHours'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

export function PublicMenuPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const [searchParams] = useSearchParams()
  const isPreview = searchParams.get('preview') === '1'

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-menu', slug],
    queryFn: () => fetchPublicMenu(slug),
  })
  const restaurant = data?.restaurant
  const sections = useMemo(() => (data ? menuSections(data.categories, data.products) : []), [data])
  const theme = useMemo(() => parseRestaurantTheme(restaurant?.theme), [restaurant?.theme])
  const hours = useMemo(() => parseOpeningHours(restaurant?.opening_hours), [restaurant?.opening_hours])

  const restaurantName = restaurant?.name
  useEffect(() => {
    if (!restaurantName) return
    const previous = document.title
    document.title = `${restaurantName} | Cardápio`
    return () => {
      document.title = previous
    }
  }, [restaurantName])

  const found = Boolean(restaurant) && !isPreview
  useEffect(() => {
    if (found) countMenuVisit(slug)
  }, [found, slug])

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!restaurant) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-5 px-5">
        <Logo />
        <h1 className="text-5xl">Cardápio não encontrado</h1>
        <p className="text-lg text-muted">
          {isError
            ? 'Não deu para abrir agora. Verifique sua internet e recarregue a página.'
            : 'Confira o link ou peça um novo ao restaurante.'}
        </p>
      </main>
    )
  }

  return (
    <div className="flex h-dvh flex-col">
      {isPreview ? (
        <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-4 py-1.5 text-white">
          <p className="text-[15px]">É assim que o cliente vê.</p>
          <Link
            to="/app"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 font-semibold focus-visible:outline-white"
          >
            <ArrowLeft className="size-[18px]" aria-hidden />
            Voltar ao painel
          </Link>
        </div>
      ) : null}
      <div className="min-h-0 flex-1">
        <MenuView
          restaurant={restaurant}
          hours={hours}
          theme={theme}
          sections={sections}
          cartKey={slug}
        />
      </div>
    </div>
  )
}
