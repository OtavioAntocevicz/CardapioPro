import { DEMO_DISHES, DEMO_HOURS, DEMO_RESTAURANT, demoSections } from '@/data/demo'
import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MenuView } from './MenuView'

const [dish] = DEMO_DISHES

function show(orders_enabled = true, dishes = DEMO_DISHES) {
  render(
    <MenuView
      restaurant={{ ...DEMO_RESTAURANT, orders_enabled }}
      hours={DEMO_HOURS}
      theme={DEFAULT_RESTAURANT_THEME}
      sections={demoSections(dishes)}
      preview
    />,
  )
}

afterEach(cleanup)

describe('MenuView', () => {
  it('soma o pedido conforme o cliente adiciona', () => {
    show()
    fireEvent.click(screen.getAllByRole('button', { name: `Adicionar ${dish.name}` })[0])
    const quantity = screen.getAllByRole('group', { name: `Quantidade de ${dish.name}` })[0]
    fireEvent.click(within(quantity).getByRole('button', { name: `Adicionar ${dish.name}` }))
    expect(quantity.textContent).toContain('2')
  })

  it('não oferece pedido quando o restaurante não recebe', () => {
    show(false)
    expect(screen.queryByRole('button', { name: `Adicionar ${dish.name}` })).toBeNull()
  })

  it('esconde prato desligado', () => {
    show(true, DEMO_DISHES.map((d) => (d.id === dish.id ? { ...d, is_available: false } : d)))
    expect(screen.queryByText(dish.name)).toBeNull()
  })
})
