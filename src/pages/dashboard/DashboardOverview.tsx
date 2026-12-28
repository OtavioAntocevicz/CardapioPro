import { PlanNotice } from '@/components/PlanNotice'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'
import { PLAN_MARKETING } from '@/data/plans'
import { effectivePlan, getPlanLimits } from '@/config/planLimits'
import { fetchCategories } from '@/services/categories'
import { fetchMenus } from '@/services/menus'
import { createRestaurant, fetchMyRestaurant } from '@/services/restaurants'
import { fetchProducts } from '@/services/products'
import { downloadMenuPdf } from '@/utils/menuPdf'
import { downloadMenuQrPng } from '@/utils/menuQr'
import { isValidSlug, slugify } from '@/utils/slug'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Copy,
  ExternalLink,
  FileDown,
  QrCode,
} from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

export function DashboardOverview() {
  const qc = useQueryClient()
  const restaurantQuery = useQuery({
    queryKey: ['my-restaurant'],
    queryFn: fetchMyRestaurant,
  })

  const restaurant = restaurantQuery.data

  const statsQuery = useQuery({
    queryKey: ['dashboard-stats', restaurant?.id],
    queryFn: async () => {
      if (!restaurant) return { categories: 0, products: 0 }
      const [cats, prods] = await Promise.all([
        fetchCategories(restaurant.id),
        fetchProducts(restaurant.id),
      ])
      return { categories: cats.length, products: prods.length }
    },
    enabled: Boolean(restaurant?.id),
  })

  const menuExportQuery = useQuery({
    queryKey: ['dashboard-menu-export', restaurant?.id],
    queryFn: async () => {
      if (!restaurant) throw new Error('Restaurante não carregado')
      const active = (await fetchMenus(restaurant.id)).find((m) => m.is_active)
      if (!active) return { categories: [], products: [] }
      const [categories, products] = await Promise.all([
        fetchCategories(restaurant.id, active.id),
        fetchProducts(restaurant.id, active.id),
      ])
      return { categories, products }
    },
    enabled: Boolean(restaurant?.id),
    staleTime: 60_000,
  })

  const createMut = useMutation({
    mutationFn: createRestaurant,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-restaurant'] }),
  })

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [includePhotosInPdf, setIncludePhotosInPdf] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  function handleNameChange(value: string) {
    setName(value)
    if (!slugTouched) setSlug(slugify(value))
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    const s = slug.trim().toLowerCase()
    if (!isValidSlug(s)) {
      return
    }
    createMut.mutate({ name, slug: s })
  }

  async function handleDownloadPdf() {
    if (!restaurant || !publicUrl) return
    const data = menuExportQuery.data
    if (!data) return
    setExportBusy(true)
    setExportError(null)
    try {
      await downloadMenuPdf({
        restaurantName: restaurant.name,
        categories: data.categories,
        products: data.products,
        includePhotos: includePhotosInPdf,
        fileBaseName: `cardapio-${restaurant.slug}`,
      })
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Não foi possível gerar o PDF.')
    } finally {
      setExportBusy(false)
    }
  }

  async function handleDownloadQr() {
    if (!restaurant || !publicUrl) return
    setExportError(null)
    try {
      await downloadMenuQrPng(publicUrl, `qrcode-cardapio-${restaurant.slug}`)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Não foi possível gerar o QR Code.')
    }
  }

  const publicUrl =
    typeof window !== 'undefined' && restaurant
      ? `${window.location.origin}/m/${restaurant.slug}`
      : ''
  const limits = getPlanLimits(restaurant)

  if (restaurantQuery.isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    )
  }

  if (restaurantQuery.isError) {
    const raw = restaurantQuery.error
    const detail =
      raw instanceof Error
        ? raw.message
        : typeof raw === 'object' &&
            raw !== null &&
            'message' in raw &&
            typeof (raw as { message: unknown }).message === 'string'
          ? (raw as { message: string }).message
          : String(raw)

    const looksLikeMissingTable =
      /does not exist|schema cache|Could not find the table|relation/i.test(detail)

    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-100">
        <p className="font-medium text-red-800 dark:text-red-50">
          Não foi possível consultar o Supabase.
        </p>
        <p className="rounded-lg bg-white/80 px-3 py-2 font-mono text-xs text-red-800 dark:bg-black/20 dark:text-red-200/95">
          {detail}
        </p>
        {looksLikeMissingTable ? (
          <div className="space-y-2 text-red-900/90 dark:text-slate-300">
            <p>
              Isso costuma significar que a{' '}
              <strong className="text-red-950 dark:text-slate-200">migração SQL</strong> ainda não foi
              executada neste projeto.
            </p>
            <ol className="list-decimal space-y-1 pl-5 text-xs">
              <li>Abra o Supabase → SQL Editor → New query.</li>
              <li>
                Cole e rode, um por vez e em ordem de nome, os arquivos de{' '}
                <code className="text-brand-700 dark:text-brand-300">
                  supabase/migrations
                </code>{' '}
                do projeto.
              </li>
              <li>
                Confira em Table Editor se a tabela{' '}
                <code className="text-brand-700 dark:text-brand-300">restaurants</code> existe.
              </li>
            </ol>
          </div>
        ) : (
          <p className="text-xs text-red-800/90 dark:text-slate-400">
            Confira se <code className="text-red-950 dark:text-slate-300">VITE_SUPABASE_URL</code> e{' '}
            <code className="text-red-950 dark:text-slate-300">VITE_SUPABASE_ANON_KEY</code> são do{' '}
            <strong>mesmo projeto</strong> no painel (Settings → API) e reinicie o{' '}
            <code className="text-red-950 dark:text-slate-300">npm run dev</code>.
          </p>
        )}
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="mx-auto max-w-lg">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Criar restaurante</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Escolha o nome e o final do link do cardápio. Dá para mudar depois.
        </p>
        <Card className="mt-6">
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <Input
              label="Nome do restaurante"
              name="name"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ex.: Cantinho da Esquina"
            />
            <Input
              label="Final do link"
              name="slug"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value.toLowerCase())
              }}
              placeholder="ex-cantinho"
            />
            <p className="text-xs text-slate-500 dark:text-slate-500">
              Seu link:{' '}
              <span className="text-slate-700 dark:text-slate-400">/m/{slug || 'nome-do-restaurante'}</span>
            </p>
            {createMut.isError ? (
              <p className="text-sm text-red-600 dark:text-red-300">
                {(createMut.error as Error).message.includes('duplicate') ||
                (createMut.error as Error).message.includes('unique')
                  ? 'Este link já está em uso. Escolha outro.'
                  : (createMut.error as Error).message}
              </p>
            ) : null}
            <Button type="submit" loading={createMut.isPending}>
              Criar restaurante
            </Button>
          </form>
        </Card>
      </div>
    )
  }

  const stats = [
    {
      label: 'Produtos',
      action: 'Gerenciar produtos',
      value: statsQuery.data?.products,
      to: '/app/products',
    },
    {
      label: 'Categorias',
      action: 'Gerenciar categorias',
      value: statsQuery.data?.categories,
      to: '/app/categories',
    },
  ]

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PlanNotice restaurant={restaurant} />
      <section className="tile-wall rounded-2xl p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <h1 className="min-w-0 text-4xl font-extrabold leading-none tracking-tight text-balance sm:text-5xl">
            {restaurant.name}
          </h1>
          <Link
            to="/app/plans"
            className="rounded-lg bg-brand-900/80 px-3 py-1.5 text-sm font-semibold hover:bg-brand-900"
          >
            Plano {PLAN_MARKETING[effectivePlan(restaurant)].name}
          </Link>
        </div>
        <p className="mt-8 text-sm text-brand-50">Link do seu cardápio</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
          <p className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2.5 text-slate-900" title={publicUrl}>
            {publicUrl}
          </p>
          <div className="flex gap-2">
            <Button variant="accent" onClick={() => void handleCopyLink()}>
              {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
            <a href={publicUrl} target="_blank" rel="noreferrer" className={buttonClass('secondary')}>
              <ExternalLink className="h-4 w-4" aria-hidden />
              Abrir
            </a>
          </div>
        </div>
        <Link
          to="/app/settings"
          className="mt-3 inline-block text-sm underline decoration-white/50 underline-offset-4 hover:decoration-white"
        >
          Editar link, contato e horário
        </Link>
      </section>

      <div className="mt-6 grid grid-cols-2 divide-x divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/60">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="group p-5 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 dark:hover:bg-slate-800/60"
          >
            <p className="font-display text-5xl font-extrabold leading-none tabular-nums text-slate-900 dark:text-white">
              {statsQuery.isLoading ? '–' : (s.value ?? 0)}
            </p>
            <p className="mt-2 text-slate-600 dark:text-slate-400">{s.label}</p>
            <p className="mt-3 text-sm font-semibold text-brand-600 group-hover:underline dark:text-brand-300">
              {s.action}
            </p>
          </Link>
        ))}
      </div>

      <Card className="mt-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Para imprimir</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Gere um PDF em formato lista (itens disponíveis do cardápio ativo) ou uma imagem do QR com o link
          público do cardápio.
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 bg-white text-brand-600 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-900"
            checked={includePhotosInPdf}
            onChange={(e) => setIncludePhotosInPdf(e.target.checked)}
          />
          <span>Incluir fotos dos pratos no PDF (arquivo maior; pode demorar um pouco)</span>
        </label>
        {exportError ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{exportError}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            className="gap-2"
            loading={exportBusy}
            disabled={menuExportQuery.isLoading || menuExportQuery.isError || exportBusy}
            onClick={() => void handleDownloadPdf()}
          >
            <FileDown className="h-4 w-4" aria-hidden />
            Baixar PDF
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="gap-2"
            disabled={!publicUrl || !limits.allowQrCode}
            onClick={() => void handleDownloadQr()}
          >
            <QrCode className="h-4 w-4" aria-hidden />
            Baixar QR Code (PNG)
          </Button>
        </div>
        {!limits.allowQrCode ? (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
            QR Code disponível a partir do plano Pro.
          </p>
        ) : null}
        {menuExportQuery.isError ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
            Não foi possível carregar os dados do cardápio para o PDF. Atualize a página.
          </p>
        ) : null}
      </Card>
    </div>
  )
}
