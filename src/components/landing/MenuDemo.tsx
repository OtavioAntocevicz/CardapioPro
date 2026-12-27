import { MenuProductItem } from '@/components/theme/MenuProductItem'
import { ThemedMenuHeader } from '@/components/theme/ThemedMenuHeader'
import { DEFAULT_RESTAURANT_THEME, type RestaurantTheme } from '@/types/theme'
import { resolveMenuTone } from '@/utils/menuTheme'
import { useState } from 'react'

type DemoItem = [name: string, price: number, description?: string]

type Demo = {
  id: string
  tab: string
  restaurant: string
  theme: RestaurantTheme
  sections: { label: string; items: DemoItem[] }[]
}

const theme = (patch: Partial<RestaurantTheme>): RestaurantTheme => ({
  ...DEFAULT_RESTAURANT_THEME,
  enabled: true,
  product_layout: 'list',
  card_style: 'flat',
  density: 'compact',
  entry_animation: 'none',
  ...patch,
})

/** Restaurantes fictícios, desenhados com os mesmos componentes do cardápio público. */
const DEMOS: Demo[] = [
  {
    id: 'boteco',
    tab: 'Boteco',
    restaurant: 'Bar da Esquina',
    theme: theme({
      background_color: '#ffd45c',
      accent_color: '#a3271b',
      font_family: 'poppins',
      heading_font_family: 'poppins',
      corner_radius: 'sm',
    }),
    sections: [
      {
        label: 'Petiscos',
        items: [
          ['Bolinho de bacalhau', 38.9, 'Porção com 8 unidades.'],
          ['Torresmo de rolo', 32],
          ['Caldinho de feijão', 14],
        ],
      },
      {
        label: 'Bebidas',
        items: [
          ['Chope 300 ml', 11.5],
          ['Caipirinha', 22],
        ],
      },
    ],
  },
  {
    id: 'pizzaria',
    tab: 'Pizzaria',
    restaurant: 'Forno Nove',
    theme: theme({
      background_color: '#1d2433',
      accent_color: '#ff8d6b',
      font_family: 'lora',
      heading_font_family: 'playfair',
      corner_radius: 'md',
    }),
    sections: [
      {
        label: 'Pizzas',
        items: [
          ['Margherita', 58, 'Tomate, muçarela e manjericão.'],
          ['Calabresa', 54],
          ['Quatro queijos', 64],
        ],
      },
      {
        label: 'Sobremesas',
        items: [
          ['Pizza de banana', 46],
          ['Tiramisù', 26],
        ],
      },
    ],
  },
  {
    id: 'cafe',
    tab: 'Cafeteria',
    restaurant: 'Café Varanda',
    theme: theme({
      background_color: '#e6eefb',
      accent_color: '#274690',
      font_family: 'dm_sans',
      heading_font_family: 'dm_sans',
      corner_radius: 'lg',
    }),
    sections: [
      {
        label: 'Cafés',
        items: [
          ['Coado na hora', 9, 'Grão da semana, 200 ml.'],
          ['Cappuccino', 14],
          ['Espresso', 7],
        ],
      },
      {
        label: 'Para comer',
        items: [
          ['Pão de queijo', 8.5],
          ['Bolo de fubá', 12],
        ],
      },
    ],
  },
]

export function MenuDemo() {
  const [activeId, setActiveId] = useState(DEMOS[0].id)
  const demo = DEMOS.find((d) => d.id === activeId) ?? DEMOS[0]
  const tone = resolveMenuTone(demo.theme)

  return (
    <div className="mx-auto w-full max-w-[340px]">
      <div className="mb-4 flex justify-center gap-1" role="group" aria-label="Exemplos de cardápio">
        {DEMOS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === activeId}
            onClick={() => setActiveId(d.id)}
            className={`h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard-400 ${
              d.id === activeId ? 'bg-white text-brand-900' : 'bg-brand-900/80 text-white hover:bg-brand-900'
            }`}
          >
            {d.tab}
          </button>
        ))}
      </div>
      <div className="rounded-[2.5rem] bg-brand-950 p-3">
        <div
          className="h-[540px] overflow-hidden rounded-[1.9rem]"
          style={{ backgroundColor: tone.background, color: tone.text, fontFamily: tone.bodyFont }}
        >
          <ThemedMenuHeader theme={demo.theme} restaurantName={demo.restaurant} compact />
          <div className="space-y-4 px-3 py-4">
            {demo.sections.map((s) => (
              <div key={s.label}>
                <p className="mb-2 text-lg font-bold" style={{ fontFamily: tone.headingFont }}>
                  {s.label}
                </p>
                <div className="space-y-2">
                  {s.items.map(([name, price, description]) => (
                    <MenuProductItem
                      key={name}
                      product={{
                        name,
                        price,
                        description: description ?? null,
                        image_url: null,
                        highlight_badge: null,
                      }}
                      view="list"
                      theme={demo.theme}
                      tone={tone}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
