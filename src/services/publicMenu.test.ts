import { afterEach, expect, it, vi } from 'vitest'
import { fetchPublicMenu } from './publicMenu'

const menu = (name: string) => ({ restaurant: { name, orders_enabled: false }, categories: [], products: [] })
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => {
  vi.unstubAllGlobals()
  delete window.earlyMenu
})

it('aproveita uma vez o pedido adiantado, e só do mesmo cardápio', async () => {
  const f = vi.fn(async () => answer(menu('da rede')))
  vi.stubGlobal('fetch', f)
  const early = () => ({ slug: 'boteco', response: Promise.resolve(answer(menu('adiantado'))) })

  window.earlyMenu = early()
  expect((await fetchPublicMenu('boteco'))?.restaurant.name).toBe('adiantado')
  expect((await fetchPublicMenu('boteco'))?.restaurant.name).toBe('da rede')
  window.earlyMenu = early()
  expect((await fetchPublicMenu('outro'))?.restaurant.name).toBe('da rede')
  expect(f).toHaveBeenCalledTimes(2)
})

it('separa cardápio que não existe de falha', async () => {
  vi.stubGlobal('fetch', async () => answer(null))
  expect(await fetchPublicMenu('x')).toBeNull()
  vi.stubGlobal('fetch', async () => answer({}, 500))
  await expect(fetchPublicMenu('x')).rejects.toThrow('500')
})
