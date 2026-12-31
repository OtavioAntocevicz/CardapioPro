/** Fontes disponíveis para o nome do restaurante e das categorias no cardápio público. */
export type ThemeFontId = 'rethink' | 'system' | 'dm_sans' | 'playfair' | 'lora' | 'poppins'

/** Foto grande, lista com foto ou só texto. */
export type ThemeProductLayout = 'cards' | 'list' | 'text'

/**
 * Visual do cardápio, guardado em `restaurants.theme` (jsonb).
 * O registro pode ter campos de versões antigas; quem salva deve preservá-los.
 */
export interface RestaurantTheme {
  enabled: boolean
  background_color: string
  /** Vazio: a cor do texto é escolhida pelo contraste. */
  text_color: string
  accent_color: string
  heading_font_family: ThemeFontId
  header_display: 'name' | 'logo'
  logo_url: string | null
  header_banner_url: string | null
  product_layout: ThemeProductLayout
  show_product_badges: boolean
  social_instagram_url: string
  social_facebook_url: string
  show_social_float: boolean
}

export const DEFAULT_RESTAURANT_THEME: RestaurantTheme = {
  enabled: false,
  background_color: '#f1efec',
  text_color: '',
  accent_color: '#ff6a1f',
  heading_font_family: 'rethink',
  header_display: 'name',
  logo_url: null,
  header_banner_url: null,
  product_layout: 'list',
  show_product_badges: true,
  social_instagram_url: '',
  social_facebook_url: '',
  show_social_float: false,
}
