/** Fontes disponíveis para o nome do restaurante e das categorias no cardápio público. */
export type ThemeFontId = 'rethink' | 'system' | 'dm_sans' | 'playfair' | 'lora' | 'poppins'

/** Foto grande, lista com foto ou só texto. */
export type ThemeProductLayout = 'cards' | 'list' | 'text'

/** Topo do cardápio: fundo da página, desenho com a cor de destaque ou foto. */
export type ThemeCover = 'none' | 'color' | 'gradient' | 'check' | 'photo'

/**
 * Visual do cardápio, guardado em `restaurants.theme` (jsonb).
 * O registro pode ter campos de versões antigas; quem salva deve preservá-los.
 */
export interface RestaurantTheme {
  enabled: boolean
  background_color: string
  /** Bloco onde ficam os pratos, a busca e as janelas. */
  surface_color: string
  /** Vazio: a cor do texto é escolhida pelo contraste. */
  text_color: string
  accent_color: string
  heading_font_family: ThemeFontId
  header_display: 'name' | 'logo'
  logo_url: string | null
  header_cover: ThemeCover
  /** Continua guardada quando a capa é outra, para poder voltar. */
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
  surface_color: '#ffffff',
  text_color: '',
  accent_color: '#ff6a1f',
  heading_font_family: 'rethink',
  header_display: 'name',
  logo_url: null,
  header_cover: 'none',
  header_banner_url: null,
  product_layout: 'list',
  show_product_badges: true,
  social_instagram_url: '',
  social_facebook_url: '',
  show_social_float: false,
}
