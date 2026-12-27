import type { RestaurantTheme } from '@/types/theme'
import {
  pickCardBorder,
  resolvedPublicTheme,
  themeFontStack,
  themeLogoAlignClass,
  themeLogoShapeClass,
} from '@/utils/menuTheme'

type ThemedMenuHeaderProps = {
  theme: RestaurantTheme
  restaurantName: string
  compact?: boolean
}

/** Cabeçalho do cardápio público com banner, logo e alinhamento. */
export function ThemedMenuHeader({ theme, restaurantName, compact = false }: ThemedMenuHeaderProps) {
  const rt = resolvedPublicTheme(theme)
  const headingFont = themeFontStack(theme.heading_font_family)
  const showLogo = theme.header_display === 'logo' && Boolean(theme.logo_url)
  const logoAlign = themeLogoAlignClass(theme.logo_align)
  const headerAlign = showLogo ? logoAlign : 'justify-center text-center'
  const shape = themeLogoShapeClass(theme.logo_shape)
  const logoW = Math.min(200, Math.max(50, theme.logo_size))

  return (
    <div
      className="border-b"
      style={{
        borderColor: pickCardBorder(theme.background_color),
        backgroundColor: theme.background_color,
      }}
    >
      {theme.header_banner_url ? (
        <div className={`relative w-full overflow-hidden ${compact ? 'h-24' : 'h-40 sm:h-56'}`}>
          <img
            src={theme.header_banner_url}
            alt=""
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-black/10 to-transparent"
            aria-hidden
          />
        </div>
      ) : null}
      <div className={`mx-auto flex max-w-2xl px-4 ${headerAlign} ${compact ? 'py-3' : 'py-6'}`}>
        <div className={showLogo ? 'max-w-full' : 'max-w-full text-center'}>
          {showLogo && theme.logo_url ? (
            <div className={`flex ${logoAlign}`}>
              <img
                src={theme.logo_url}
                alt={restaurantName}
                className={`object-contain ${shape}`}
                style={{ width: logoW, maxWidth: '100%', height: 'auto', maxHeight: logoW * 0.6 }}
              />
            </div>
          ) : (
            <h1
              className={`font-bold leading-tight tracking-tight text-balance ${compact ? 'text-xl' : 'text-4xl'}`}
              style={{ color: rt.effective_text_color, fontFamily: headingFont }}
            >
              {restaurantName}
            </h1>
          )}
        </div>
      </div>
    </div>
  )
}
