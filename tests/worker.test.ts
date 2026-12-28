// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import worker, { PREVIEW_BOTS } from '../worker/index'
import vercel from '../vercel.json'

const today = new Date().toISOString().slice(0, 10)
let rows: { day: string; total: number }[]
let writes: number

const env = {
  VITE_SUPABASE_URL: 'https://x.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'k',
  ASSETS: { fetch: async () => new Response('site') },
  USAGE_DB: {
    prepare: () => ({
      bind: () => ({
        run: async () => {
          writes++
        },
        all: async () => ({ results: rows }),
      }),
    }),
  },
} as unknown as Env

async function ask(path: string, headers: Record<string, string> = {}) {
  const pending: Promise<unknown>[] = []
  const ctx = { waitUntil: (p: Promise<unknown>) => pending.push(p) } as unknown as ExecutionContext
  const req = new Request(`https://site.app${path}`, { headers }) as Parameters<typeof worker.fetch>[0]
  const res = await worker.fetch(req, env, ctx)
  await Promise.all(pending)
  return res
}
const supabaseAnswers = (body: unknown, status = 200) => {
  const f = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', f)
  return f
}

beforeEach(() => {
  rows = []
  writes = 0
  vi.stubEnv('VITE_SUPABASE_URL', 'https://x.supabase.co')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'k')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it('pessoa recebe o site; robô recebe a prévia; os dois contam', async () => {
  const f = supabaseAnswers({ name: 'Boteco', slug: 'boteco', address: null, photo_url: null, theme: null })
  expect(await (await ask('/m/boteco', { 'user-agent': 'Safari' })).text()).toBe('site')
  expect(f).not.toHaveBeenCalled()
  const preview = await (await ask('/m/boteco', { 'user-agent': 'WhatsApp/2.24' })).text()
  expect(preview).toContain('<title>Boteco | Cardápio</title>')
  expect(preview).toContain('content="https://site.app/m/boteco"')
  expect(writes).toBe(2)
})

it('uso só para administrador', async () => {
  const f = supabaseAnswers(false)
  expect((await ask('/api/usage')).status).toBe(403)
  expect(f).not.toHaveBeenCalled()
  expect((await ask('/api/usage', { authorization: 'Bearer cliente' })).status).toBe(403)
  supabaseAnswers({ message: 'JWT expired' }, 401)
  expect((await ask('/api/usage', { authorization: 'Bearer velho' })).status).toBe(403)
})

it('uso separa hoje do maior dia recente', async () => {
  supabaseAnswers(true)
  rows = [
    { day: '2026-01-01', total: 900 },
    { day: '2026-01-02', total: 300 },
    { day: today, total: 42 },
  ]
  const res = await ask('/api/usage', { authorization: 'Bearer admin' })
  expect(await res.json()).toEqual({ limit: 100_000, today: 42, recentPeak: 900 })
})

it('robôs iguais na Cloudflare e na Vercel', () => {
  expect(vercel.rewrites[0].has![0].value).toBe(`.*(${PREVIEW_BOTS.source}).*`)
})
