import { Logo } from '@/components/Logo'

export function MissingSupabaseConfig() {
  return (
    <main className="wrap flex min-h-dvh items-center justify-center">
      <div className="card max-w-xl space-y-4">
        <Logo />
        <h1>Faltam as variáveis do Supabase</h1>
        <p>
          O build não recebeu <code>VITE_SUPABASE_URL</code> nem <code>VITE_SUPABASE_ANON_KEY</code>. No Vite elas
          precisam existir no momento do build, não só no runtime.
        </p>
        <p className="text-muted">
          Na Cloudflare, os valores ficam em <code>wrangler.json</code>. Localmente, copie <code>.env.example</code>{' '}
          para <code>.env</code> e preencha.
        </p>
      </div>
    </main>
  )
}
