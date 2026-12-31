import {
  DEFAULT_RESTAURANT_THEME,
  type RestaurantTheme,
  type ThemeCover,
  type ThemeFontId,
  type ThemeProductLayout,
} from '@/types/theme'

export const INK = '#181715'
const PAPER_TEXT = '#fbf8f4'
const HEX = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/

export function normalizeHex(input: string): string | null {
  const m = input.trim().match(HEX)
  if (!m) return null
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
  return `#${h.toLowerCase()}`
}

function channels(hex: string): number[] {
  const h = normalizeHex(hex) ?? '#808080'
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}

/** Luminância relativa (sRGB), 0 a 1. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const x = c / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
  const [x, y] = [relativeLuminance(a), relativeLuminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** A cor da marca ou branco. Nos tons médios, onde nenhum dos dois chega a 4,5:1, preto puro. */
export function pickContrastTextColor(background: string): string {
  return [INK, '#ffffff'].find((color) => contrastRatio(color, background) >= 4.5) ?? '#000000'
}

/** `amount` de `hex` e o resto de `other`. */
function mix(hex: string, other: string, amount: number): string {
  const b = channels(other)
  return `#${channels(hex)
    .map((c, i) => Math.round(c * amount + b[i] * (1 - amount)).toString(16).padStart(2, '0'))
    .join('')}`
}

/** Leva a cor em direção ao branco (255) ou ao preto (0). */
const shift = (hex: string, target: 0 | 255, amount: number) =>
  mix(target ? '#ffffff' : '#000000', hex, amount)

const FONT_STACK: Record<ThemeFontId, string> = {
  rethink: '"Rethink Sans Variable", system-ui, sans-serif',
  system: 'system-ui, sans-serif',
  dm_sans: '"DM Sans", system-ui, sans-serif',
  playfair: '"Playfair Display", Georgia, serif',
  lora: '"Lora", Georgia, serif',
  poppins: '"Poppins", system-ui, sans-serif',
}

export function themeFontStack(id: ThemeFontId): string {
  return FONT_STACK[id]
}

const isFont = (v: unknown): v is ThemeFontId => typeof v === 'string' && Object.hasOwn(FONT_STACK, v)

/** `compact` é o nome antigo da lista enxuta. */
const LAYOUTS: Record<string, ThemeProductLayout> = {
  cards: 'cards',
  list: 'list',
  compact: 'list',
  text: 'text',
}

const COVERS: ThemeCover[] = ['none', 'color', 'gradient', 'check', 'photo']

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Antes o bloco dos pratos não tinha cor própria: seguia o fundo. Mantém quem salvou assim. */
const oldSurface = (background: string) =>
  relativeLuminance(background) < 0.12 ? shift(background, 255, 0.1) : '#ffffff'

/** Lê o JSON salvo, trocando o que faltar ou estiver inválido pelo padrão. */
export function parseRestaurantTheme(raw: unknown): RestaurantTheme {
  const base = DEFAULT_RESTAURANT_THEME
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...base }
  const o = raw as Record<string, unknown>
  const banner = text(o.header_banner_url) || null
  // Antes havia só a foto: quem tem uma continua com ela.
  const cover = COVERS.find((c) => c === o.header_cover) ?? (banner ? 'photo' : 'none')
  const background = normalizeHex(text(o.background_color)) ?? base.background_color
  const font = [o.heading_font_family, o.font_family].find(isFont)
  return {
    enabled: Boolean(o.enabled),
    background_color: background,
    surface_color: normalizeHex(text(o.surface_color)) ?? oldSurface(background),
    text_color: normalizeHex(text(o.text_color)) ?? '',
    accent_color: normalizeHex(text(o.accent_color)) ?? base.accent_color,
    heading_font_family: font ?? base.heading_font_family,
    header_display: o.header_display === 'logo' ? 'logo' : 'name',
    logo_url: text(o.logo_url) || null,
    header_cover: cover === 'photo' && !banner ? 'none' : cover,
    header_banner_url: banner,
    product_layout: LAYOUTS[text(o.product_layout)] ?? base.product_layout,
    show_product_badges: o.show_product_badges === undefined ? true : Boolean(o.show_product_badges),
    social_instagram_url: text(o.social_instagram_url),
    social_facebook_url: text(o.social_facebook_url),
    show_social_float: Boolean(o.show_social_float),
  }
}

/** Cores e fonte já resolvidas para desenhar o cardápio. */
export type MenuTone = {
  background: string
  /** Texto direto sobre o fundo. */
  onBackground: string
  surface: string
  /** Texto sobre a superfície dos pratos. */
  text: string
  /** Descrições e detalhes: mais claro que `text` onde ainda dá para ler. */
  muted: string
  accent: string
  accentFg: string
  /** Segunda cor das capas. Afasta-se de `accentFg`, para o nome continuar legível. */
  accentShade: string
  headingFont: string
}

function shadeOf(accent: string, fg: string): string {
  if (fg !== '#ffffff') return shift(accent, 255, 0.4)
  // Escurecer um quase preto não apareceria.
  return relativeLuminance(accent) < 0.03 ? shift(accent, 255, 0.25) : shift(accent, 0, 0.35)
}

export function resolveMenuTone(saved: RestaurantTheme): MenuTone {
  const theme = saved.enabled ? saved : DEFAULT_RESTAURANT_THEME
  const background = theme.background_color
  const surface = theme.surface_color
  // A cor de texto escolhida em versões antigas só vale onde dá para ler.
  const chosen = theme.text_color
  const legible =
    chosen && contrastRatio(chosen, background) >= 4.5 && contrastRatio(chosen, surface) >= 4.5
  const onSurface = legible
    ? chosen
    : ([INK, PAPER_TEXT].find((c) => contrastRatio(c, surface) >= 4.5) ?? pickContrastTextColor(surface))
  const soft = mix(onSurface, surface, 0.74)
  const accentFg = pickContrastTextColor(theme.accent_color)
  return {
    background,
    onBackground: legible ? chosen : pickContrastTextColor(background),
    surface,
    text: onSurface,
    muted: contrastRatio(soft, surface) >= 4.5 ? soft : onSurface,
    accent: theme.accent_color,
    accentFg,
    accentShade: shadeOf(theme.accent_color, accentFg),
    headingFont: themeFontStack(theme.heading_font_family),
  }
}
