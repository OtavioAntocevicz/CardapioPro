import { GET as menuPreview } from '../api/menu-preview'
import { countRequest, usageResponse } from './usage'

/** Robôs que montam a prévia do link e não executam JavaScript. */
export const PREVIEW_BOTS =
  /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|Pinterest|SkypeUriPreview/

/**
 * Só passam por aqui `/m/*`, `/api/*` e endereços sem arquivo (`run_worker_first` no wrangler.json).
 * O resto do site é estático e não conta no limite diário.
 */
export default {
  async fetch(request, env, ctx) {
    ctx.waitUntil(countRequest(env))

    const url = new URL(request.url)
    if (url.pathname === '/api/usage') return usageResponse(request, env)
    if (url.pathname.startsWith('/api/')) return new Response('Não encontrado', { status: 404 })

    const slug = url.pathname.match(/^\/m\/([^/]+)\/?$/)?.[1]
    if (slug && PREVIEW_BOTS.test(request.headers.get('user-agent') ?? '')) {
      return menuPreview(new Request(`${url.origin}/api/menu-preview?slug=${slug}`))
    }
    return env.ASSETS.fetch(request)
  },
} satisfies ExportedHandler<Env>
