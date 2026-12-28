import { ProductHighlightBadgeView } from '@/components/theme/ProductHighlightBadge'
import type { Product } from '@/types/database'
import type { RestaurantTheme } from '@/types/theme'
import { formatPrice } from '@/utils/format'
import {
  themeCardBackdropFilter,
  themeCardBorderCss,
  themeCardInsetShadow,
  themeCornerClasses,
  themeEntryAnimationClass,
  themeEntryAnimationDelay,
  type MenuTone,
} from '@/utils/menuTheme'
import type { CSSProperties, ReactNode } from 'react'

type MenuProductItemProps = {
  product: Pick<Product, 'name' | 'description' | 'price' | 'image_url' | 'highlight_badge'>
  view: 'blocks' | 'list'
  theme: RestaurantTheme
  tone: MenuTone
  index?: number
  /** Botão de pedido, quando o restaurante recebe pedidos. */
  action?: ReactNode
}

/**
 * Item do cardápio público. Sem foto, o prato vira linha tipográfica
 * (nome, pontilhado, preço) em vez de ganhar um quadro vazio.
 */
export function MenuProductItem({ product, view, theme, tone, index = 0, action }: MenuProductItemProps) {
  const compact = theme.density === 'compact' || theme.product_layout === 'compact'
  const corners = themeCornerClasses(theme.corner_radius)
  const asBlock = view === 'blocks'
  const hasPhoto = Boolean(product.image_url)
  const badge = theme.enabled && theme.show_product_badges ? product.highlight_badge : null

  const cardStyle: CSSProperties = {
    ...themeCardBorderCss(theme.card_border_style),
    borderColor: tone.border,
    backgroundColor: tone.cardBg,
    boxShadow: theme.enabled ? themeCardInsetShadow(theme.card_style, tone.text, view) : undefined,
    animationDelay: themeEntryAnimationDelay(index),
    ...themeCardBackdropFilter(theme.card_opacity),
  }

  const badgeView = (className: string) =>
    badge ? (
      <ProductHighlightBadgeView
        badge={badge}
        accentColor={tone.accent}
        accentFg={tone.accentFg}
        style={theme.badge_style}
        className={className}
      />
    ) : null

  const photo = (className: string) => (
    <img
      src={product.image_url ?? undefined}
      alt=""
      className={`object-cover object-center ${className}`}
      style={{ backgroundColor: `${tone.text}12` }}
      loading="lazy"
      decoding="async"
    />
  )

  const nameSize = compact ? 'text-base' : asBlock && hasPhoto ? 'text-xl' : 'text-lg'

  return (
    <article
      className={`overflow-hidden ${asBlock ? corners.card : corners.cardSmall} ${
        asBlock ? '' : `flex ${compact ? 'gap-3 p-2.5' : 'gap-4 p-3'}`
      } ${themeEntryAnimationClass(theme.entry_animation)}`}
      style={cardStyle}
    >
      {hasPhoto && asBlock ? (
        <div className="relative">
          {photo('aspect-[16/10] w-full')}
          {badgeView('absolute left-3 top-3')}
        </div>
      ) : null}
      {hasPhoto && !asBlock
        ? photo(`shrink-0 ${corners.thumbSmall} ${compact ? 'h-16 w-16' : 'h-24 w-24'}`)
        : null}

      <div
        className={`min-w-0 flex-1 ${asBlock ? (compact ? 'px-3 py-2.5' : 'px-4 py-3.5') : hasPhoto ? 'self-center' : 'px-1.5 py-1'}`}
      >
        {hasPhoto && asBlock ? null : badgeView('mb-1')}
        <div className="flex items-baseline gap-2">
          <h3
            className={`min-w-0 font-semibold leading-snug ${nameSize}`}
            style={{ fontFamily: tone.headingFont }}
          >
            {product.name}
          </h3>
          <span className="menu-leader" aria-hidden />
          <p
            className={`shrink-0 font-bold tabular-nums ${compact ? 'text-base' : 'text-lg'}`}
            style={{ color: tone.accent }}
          >
            {formatPrice(Number(product.price))}
          </p>
        </div>
        {product.description ? (
          <p
            className={`mt-0.5 max-w-prose leading-relaxed opacity-80 ${compact ? 'text-sm' : 'text-[15px]'} ${asBlock ? '' : 'line-clamp-3'}`}
          >
            {product.description}
          </p>
        ) : null}
        {action ? <div className="mt-2 flex justify-end">{action}</div> : null}
      </div>
    </article>
  )
}
