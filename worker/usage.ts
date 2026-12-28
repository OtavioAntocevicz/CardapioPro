/** Limite diário do plano gratuito da Cloudflare. Zera à meia-noite UTC (21h em Brasília). */
export const DAILY_LIMIT = 100_000

const utcDay = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10)

/**
 * Soma um acesso. Uma linha escrita por acesso: o D1 gratuito também permite 100 mil escritas por
 * dia, então o contador aguenta até o limite do próprio site.
 */
export async function countRequest(env: Env): Promise<void> {
  try {
    await env.USAGE_DB.prepare(
      'insert into daily_requests (day, total) values (?, 1) on conflict (day) do update set total = total + 1',
    )
      .bind(utcDay())
      .run()
  } catch (err) {
    console.error(JSON.stringify({ message: 'falha ao contar acesso', error: String(err) }))
  }
}

async function isPlatformAdmin(request: Request, env: Env): Promise<boolean> {
  const authorization = request.headers.get('authorization')
  if (!authorization) return false
  const res = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/rpc/is_platform_admin`, {
    method: 'POST',
    headers: { apikey: env.VITE_SUPABASE_ANON_KEY, authorization, 'content-type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(4000),
  })
  return res.ok && (await res.json()) === true
}

/** Uso de hoje e o maior dos 6 dias anteriores. Só para administradores. */
export async function usageResponse(request: Request, env: Env): Promise<Response> {
  const headers = { 'cache-control': 'no-store' }
  try {
    if (!(await isPlatformAdmin(request, env))) {
      return Response.json({ error: 'Acesso restrito.' }, { status: 403, headers })
    }
    const today = utcDay()
    const { results } = await env.USAGE_DB.prepare('select day, total from daily_requests where day >= ?')
      .bind(utcDay(6))
      .all<{ day: string; total: number }>()
    return Response.json(
      {
        limit: DAILY_LIMIT,
        today: results.find((r) => r.day === today)?.total ?? 0,
        recentPeak: Math.max(0, ...results.filter((r) => r.day !== today).map((r) => r.total)),
      },
      { headers },
    )
  } catch (err) {
    console.error(JSON.stringify({ message: 'falha ao ler o uso', error: String(err) }))
    return Response.json({ error: 'Uso indisponível agora.' }, { status: 503, headers })
  }
}
