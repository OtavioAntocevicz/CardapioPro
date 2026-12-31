import type { ThemeFontId } from '@/types/theme'

/** As outras opções já vêm com o site ou com o aparelho. */
const GOOGLE_FONTS: Partial<Record<ThemeFontId, string>> = {
  dm_sans: 'DM+Sans:opsz,wght@9..40,400..700',
  playfair: 'Playfair+Display:wght@400..700',
  lora: 'Lora:wght@400..700',
  poppins: 'Poppins:wght@400;500;600;700',
}
export const GOOGLE_FONT_IDS = Object.keys(GOOGLE_FONTS) as ThemeFontId[]

/** Busca a fonte só quando o visual a usa. O texto aparece antes, com a fonte do aparelho. */
export function loadThemeFont(id: ThemeFontId): void {
  const family = GOOGLE_FONTS[id]
  if (!family) return
  const href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`
  if (document.querySelector(`link[href="${href}"]`)) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.append(link)
}
