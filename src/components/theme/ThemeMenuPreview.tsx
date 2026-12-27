import { MenuProductItem } from '@/components/theme/MenuProductItem'
import { ThemedMenuHeader } from '@/components/theme/ThemedMenuHeader'
import type { RestaurantTheme } from '@/types/theme'
import { parseRestaurantTheme, resolveMenuTone, themeGapBlocks, themeGapList } from '@/utils/menuTheme'

type ThemeMenuPreviewProps = {
  theme: RestaurantTheme
  restaurantName?: string
}

const SAMPLE_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="#7a4a2a"/><circle cx="160" cy="104" r="82" fill="#f3efe7"/><circle cx="160" cy="104" r="64" fill="#fff"/><path d="M112 96c10-34 84-38 98-4 8 22-20 40-50 40s-54-12-48-36z" fill="#b5581f"/><path d="M124 92c14-20 60-22 74-4" stroke="#f0b64a" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="134" cy="138" r="9" fill="#5f9440"/><circle cx="152" cy="146" r="8" fill="#76ab4f"/><circle cx="192" cy="136" r="10" fill="#d6402c"/></svg>',
)}`

const SAMPLES = [
  {
    name: 'Filé à parmegiana',
    description: 'Arroz, fritas e salada.',
    price: 62,
    image_url: SAMPLE_PHOTO,
    highlight_badge: 'bestseller',
  },
  {
    name: 'Caldinho de feijão',
    description: null,
    price: 14,
    image_url: null,
    highlight_badge: 'new',
  },
] as const

/** Amostra do cardápio público no estúdio; usa os mesmos componentes da página real. */
export function ThemeMenuPreview({ theme, restaurantName = 'Seu restaurante' }: ThemeMenuPreviewProps) {
  const parsed = parseRestaurantTheme(theme)

  if (!parsed.enabled) {
    return (
      <div className="bg-slate-50 px-4 py-8 text-center text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-400">
        Ative o tema para ver a prévia com suas cores e fontes.
      </div>
    )
  }

  const tone = resolveMenuTone(parsed)
  const view = parsed.product_layout === 'cards' ? 'blocks' : 'list'
  const gap = view === 'blocks' ? themeGapBlocks(parsed.density) : themeGapList(parsed.density)

  return (
    <div
      className="min-h-full"
      style={{ backgroundColor: tone.background, color: tone.text, fontFamily: tone.bodyFont }}
    >
      <ThemedMenuHeader theme={parsed} restaurantName={restaurantName} compact />
      <div className="flex gap-4 border-b px-3" style={{ borderColor: tone.border }} aria-hidden>
        {['Tudo', 'Pratos', 'Bebidas'].map((label, i) => (
          <span
            key={label}
            className={`border-b-2 py-2 text-xs font-semibold ${i ? 'opacity-75' : ''}`}
            style={{ borderColor: i ? 'transparent' : tone.accent }}
          >
            {label}
          </span>
        ))}
      </div>
      <div className={`flex flex-col px-3 py-4 ${gap}`}>
        {SAMPLES.map((p, i) => (
          <MenuProductItem key={p.name} product={p} view={view} theme={parsed} tone={tone} index={i} />
        ))}
      </div>
    </div>
  )
}
