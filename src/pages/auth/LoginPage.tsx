import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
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
    <AuthLayout title="Entrar" subtitle="Seu cardápio está do jeito que você deixou.">
        <form onSubmit={handleSubmit} className="grid gap-[18px]">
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
          {error ? (
            <p role="alert" className="field-error">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="xl" loading={loading}>
            Entrar
          </Button>
        </form>
        <p className="mt-[18px] flex flex-wrap gap-2">
          <Link
            to="/register"
            className="btn btn-quiet"
          >
            Criar conta
          </Link>
          <Link to="/recuperar-senha" className="btn btn-quiet">
            Esqueci a senha
          </Link>
        </p>
    </AuthLayout>
  )
}
