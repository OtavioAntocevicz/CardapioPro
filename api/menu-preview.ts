/**
 * Prévia do link do cardápio no WhatsApp, Facebook, Telegram e afins. Esses robôs não executam
 * JavaScript, então o `vercel.json` manda só eles para cá. Pessoas recebem o site estático e
 * não dependem desta função.
 */

type MenuPreview = {
  name: string
  slug: string
  address: string | null
  photo_url: string | null
  theme: { enabled?: boolean; header_banner_url?: string | null; logo_url?: string | null } | null
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c])

async function fetchPreview(slug: string): Promise<MenuPreview | null> {
  const key = process.env.VITE_SUPABASE_ANON_KEY!.trim()
  const url = `${process.env.VITE_SUPABASE_URL!.trim()}/rest/v1/rpc/public_restaurant`
  const res = await fetch(url, {
    method: 'POST',
    headers: { apikey: key, 'content-type': 'application/json' },
    body: JSON.stringify({ p_slug: slug }),
    signal: AbortSignal.timeout(4000),
  })
  if (!res.ok) throw new Error(`Supabase respondeu ${res.status}`)
  return (await res.json()) as MenuPreview | null
}

export async function GET(request: Request): Promise<Response> {
  const { origin, searchParams } = new URL(request.url)
  const slug = searchParams.get('slug') ?? ''

  let menu: MenuPreview | null = null
  let failed = false
  try {
    menu = await fetchPreview(slug)
  } catch (err) {
    failed = true
    console.error('[menu-preview]', err)
  }

  const theme = menu?.theme?.enabled ? menu.theme : null
  const title = menu ? `${menu.name} | Cardápio` : 'CardápioPro'
  const description = menu
    ? `Veja os pratos e preços${menu.address ? `. ${menu.address}` : '.'}`
    : 'Cardápio digital para restaurantes.'
  const image = theme?.header_banner_url || menu?.photo_url || theme?.logo_url || `${origin}/icon-512.png`

  const tags = {
    'og:type': 'website',
    'og:locale': 'pt_BR',
    'og:site_name': 'CardápioPro',
    'og:title': title,
    'og:description': description,
    'og:url': `${origin}/m/${encodeURIComponent(menu?.slug ?? slug)}`,
    'og:image': image,
    'twitter:card': 'summary_large_image',
  }
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${Object.entries(tags)
  .map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}">`)
  .join('\n')}
</head>
<body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></body>
</html>
`
  return new Response(html, {
    status: menu || failed ? 200 : 404,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': failed ? 'no-store' : 'public, max-age=0, s-maxage=300',
    },
  })
}
