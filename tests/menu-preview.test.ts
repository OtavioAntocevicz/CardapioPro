// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GET } from '../api/menu-preview'
import vercel from '../vercel.json'

const ask = (slug: string) => GET(new Request(`https://site.app/api/menu-preview?slug=${slug}`))
const answer = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })))
const menu = { name: 'Boteco', slug: 'boteco', address: null, photo_url: null, theme: null }

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it('escapa o que o restaurante escreveu', async () => {
  answer({ ...menu, name: '"><script>alert(1)</script>', address: 'Rua "A" & B' })
  const html = await (await ask('boteco')).text()
  expect(html).not.toContain('<script>')
  expect(html).toContain('Rua &quot;A&quot; &amp; B')
})

it('usa banner, depois foto de prato, depois logo, depois o ícone', async () => {
  const image = async (body: object) => {
    answer({ ...menu, ...body })
    return (await (await ask('boteco')).text()).match(/og:image" content="([^"]*)/)![1]
  }
  const theme = { enabled: true, header_banner_url: 'banner', logo_url: 'logo' }
  expect(await image({ theme, photo_url: 'foto' })).toBe('banner')
  expect(await image({ theme: { ...theme, header_banner_url: null }, photo_url: 'foto' })).toBe('foto')
  expect(await image({ theme: { ...theme, header_banner_url: null } })).toBe('logo')
  expect(await image({ theme: { ...theme, enabled: false } })).toBe('https://site.app/icon-512.png')
})

it('restaurante inexistente é 404; falha do banco responde sem guardar em cache', async () => {
  answer(null)
  expect((await ask('nada')).status).toBe(404)
  answer({}, 500)
  const res = await ask('boteco')
  expect([res.status, res.headers.get('cache-control')]).toEqual([200, 'no-store'])
})

it('só robôs de prévia vão para a função', () => {
  const bots = new RegExp(`^${vercel.rewrites[0].has![0].value}$`)
  expect('WhatsApp/2.24.6.77 A').toMatch(bots)
  expect('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)').toMatch(bots)
  expect('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1').not.toMatch(bots)
})
