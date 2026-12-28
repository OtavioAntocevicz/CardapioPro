import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '@/layouts/AuthLayout'
import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'

export function LoginPage() {
  const user = useAuthStore((s) => s.user)
  const initialized = useAuthStore((s) => s.initialized)
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/app'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (initialized && user) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const { error: err } = await getSupabase().auth.signInWithPassword({ email, password })
    setLoading(false)
    if (err) {
      setError(
        err.code === 'invalid_credentials'
          ? 'Email ou senha inválidos.'
          : err.code === 'email_not_confirmed'
            ? 'Confirme seu email pelo link que enviamos antes de entrar.'
            : err.message,
      )
      return
    }
  }

  return (
    <AuthLayout title="Entrar" subtitle="Acesse o seu painel.">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            type="email"
            name="email"
            label="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            name="password"
            label="Senha"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Link
            to="/recuperar-senha"
            className="-mt-2 self-start py-1 text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Esqueci minha senha
          </Link>
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full py-3 text-base" loading={loading}>
            Entrar
          </Button>
        </form>
        <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
          Não tem conta?{' '}
          <Link
            to="/register"
            className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Criar conta
          </Link>
        </p>
    </AuthLayout>
  )
}
