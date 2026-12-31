import { afterEach, expect, it, vi } from 'vitest'
import { countMenuVisit, fetchPublicMenu } from './publicMenu'

const menu = (name: string) => ({ restaurant: { name, orders_enabled: false }, categories: [], products: [] })
const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => {
  vi.unstubAllGlobals()
  delete window.earlyMenu
  localStorage.clear()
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

it('conta um acesso por dia em cada aparelho, e não conta o dono', () => {
  const f = vi.fn(async () => answer(null))
  vi.stubGlobal('fetch', f)
  countMenuVisit('boteco')
  countMenuVisit('boteco')
  expect(f).toHaveBeenCalledTimes(1)
  countMenuVisit('outro')
  expect(f).toHaveBeenCalledTimes(2)
  localStorage.setItem('cardapiopro:acesso:boteco', '2020-01-01')
  countMenuVisit('boteco')
  expect(f).toHaveBeenCalledTimes(3)
  localStorage.setItem('sb-x-auth-token', '{}')
  countMenuVisit('mais-um')
  expect(f).toHaveBeenCalledTimes(3)
})
