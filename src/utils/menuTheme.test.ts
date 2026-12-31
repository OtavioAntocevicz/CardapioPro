import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { describe, expect, it } from 'vitest'
import { contrastRatio, parseRestaurantTheme, resolveMenuTone } from './menuTheme'

describe('parseRestaurantTheme', () => {
  it('usa o padrão quando está vazio ou inválido', () => {
    expect(parseRestaurantTheme(null)).toEqual(DEFAULT_RESTAURANT_THEME)
    expect(parseRestaurantTheme({ product_layout: 'x', accent_color: 'azul', heading_font_family: 'comic' })).toEqual(
      DEFAULT_RESTAURANT_THEME,
    )
  })

  it('entende o que as versões antigas salvaram', () => {
    const t = parseRestaurantTheme({
      enabled: true,
      product_layout: 'compact',
      card_style: 'flat',
      font_family: 'lora',
      accent_color: '#9A3412',
    })
    expect(t).toMatchObject({
      enabled: true,
      product_layout: 'list',
      heading_font_family: 'lora',
      accent_color: '#9a3412',
      show_product_badges: true,
    })
    expect(t).not.toHaveProperty('card_style')
  })
})

describe('resolveMenuTone', () => {
  const tone = (background_color: string, accent_color: string, text_color = '') =>
    resolveMenuTone({ ...DEFAULT_RESTAURANT_THEME, enabled: true, background_color, accent_color, text_color })

  it.each(['#f1efec', '#ffffff', '#181715', '#0f172a', '#c8321f', '#f2b705', '#777777', '#1f5fbf'])(
    'mantém o texto legível sobre %s',
    (color) => {
      const t = tone(color, color)
      expect(contrastRatio(t.onBackground, t.background)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(t.text, t.surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(t.accentFg, t.accent)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('só respeita a cor de texto salva quando dá para ler', () => {
    expect(tone('#fef7ed', '#9a3412', '#7c2d12').text).toBe('#7c2d12')
    expect(tone('#fef7ed', '#9a3412', '#fde68a').text).not.toBe('#fde68a')
  })

  it('ignora o visual desligado', () => {
    expect(resolveMenuTone({ ...DEFAULT_RESTAURANT_THEME, accent_color: '#1f5fbf' }).accent).toBe('#ff6a1f')
  })
})

describe('capa', () => {
  it('foto salva antes das variações continua no ar', () => {
    expect(parseRestaurantTheme({ header_banner_url: 'https://x/y.jpg' }).header_cover).toBe('photo')
    expect(parseRestaurantTheme({}).header_cover).toBe('none')
    expect(parseRestaurantTheme({ header_cover: 'photo' }).header_cover).toBe('none')
    expect(parseRestaurantTheme({ header_cover: 'check', header_banner_url: 'https://x/y.jpg' })).toMatchObject({
      header_cover: 'check',
      header_banner_url: 'https://x/y.jpg',
    })
  })

  it.each(['#ff6a1f', '#c8321f', '#f2b705', '#2f7d4f', '#1f5fbf', '#181715', '#ffffff', '#777777', '#000000'])(
    'o nome fica legível nas duas cores da capa com %s',
    (accent_color) => {
      const tone = resolveMenuTone({ ...DEFAULT_RESTAURANT_THEME, enabled: true, accent_color })
      expect(contrastRatio(tone.accentFg, tone.accent)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(tone.accentFg, tone.accentShade)).toBeGreaterThanOrEqual(4.5)
    },
  )
})

describe('bloco dos pratos', () => {
  const theme = (patch: object) => ({ ...DEFAULT_RESTAURANT_THEME, enabled: true, ...patch })

  it('não muda quando o fundo muda', () => {
    for (const background_color of ['#924f4f', '#884949', '#000000'])
      expect(resolveMenuTone(theme({ background_color })).surface).toBe('#ffffff')
  })

  it('visual salvo antes da cor própria continua igual', () => {
    expect(parseRestaurantTheme({ background_color: '#924f4f' }).surface_color).toBe('#ffffff')
    expect(parseRestaurantTheme({ background_color: '#181715' }).surface_color).toBe('#2f2e2c')
    expect(parseRestaurantTheme({ background_color: '#181715', surface_color: '#fbeee4' }).surface_color).toBe('#fbeee4')
  })

  it.each(['#ffffff', '#2f2e2c', '#924f4f', '#777777', '#f2b705', '#1f5fbf', '#8b8b8b', '#000000'])(
    'texto e descrição legíveis no bloco %s',
    (surface_color) => {
      const tone = resolveMenuTone(theme({ surface_color }))
      expect(contrastRatio(tone.text, surface_color)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(tone.muted, surface_color)).toBeGreaterThanOrEqual(4.5)
    },
  )
})
