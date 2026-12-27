import { MenuProductItem } from '@/components/theme/MenuProductItem'
import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { resolveMenuTone } from '@/utils/menuTheme'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

const product = {
  name: 'Feijoada',
  description: 'Quartas e sábados.',
  price: 49.9,
  image_url: null,
  highlight_badge: 'new' as const,
}

function renderItem(enabled: boolean, image_url: string | null = null) {
  const theme = { ...DEFAULT_RESTAURANT_THEME, enabled }
  return render(
    <MenuProductItem
      product={{ ...product, image_url }}
      view="blocks"
      theme={theme}
      tone={resolveMenuTone(theme)}
    />,
  )
}

describe('MenuProductItem', () => {
  it('sem foto, mostra nome e preço sem reservar imagem', () => {
    const { container } = renderItem(false)
    expect(screen.getByRole('heading', { name: 'Feijoada' })).toBeInTheDocument()
    expect(screen.getByText(/49,90/)).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('com foto, renderiza a imagem do produto', () => {
    const { container } = renderItem(false, 'https://exemplo.com/a.jpg')
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://exemplo.com/a.jpg')
  })

  it('só exibe o selo quando a personalização está ativa', () => {
    const { unmount } = renderItem(false)
    expect(screen.queryByText(/Novo/)).toBeNull()
    unmount()
    renderItem(true)
    expect(screen.getByText(/Novo/)).toBeInTheDocument()
  })
})
