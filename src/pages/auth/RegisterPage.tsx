import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { AuthLayout } from '@/layouts/AuthLayout'
import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

export function RegisterPage() {
  const user = useAuthStore((s) => s.user)
  const initialized = useAuthStore((s) => s.initialized)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null)

  if (initialized && user) {
    return <Navigate to="/app" replace />
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading) return
    setError(null)
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) {
      setError('Informe um email válido.')
      return
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.')
      return
    }
    setLoading(true)
    const { data, error: err } = await getSupabase().auth.signUp({
      email: normalizedEmail,
      password,
      options: { emailRedirectTo: `${window.location.origin}/app` },
    })
    setLoading(false)
    if (err) {
      setError(
        err.code === 'user_already_exists' ? 'Este email já tem conta. Entre ou recupere a senha.' : err.message,
      )
      return
    }
    // Com a confirmação de email ligada no Supabase, a sessão só começa pelo link do email.
    if (!data.session) setConfirmEmail(normalizedEmail)
  }

  if (confirmEmail) {
    return (
      <AuthLayout title="Confirme seu email" subtitle={`Enviamos um link para ${confirmEmail}.`}>
        <p>
          Abra o link para começar. Se não chegar em alguns minutos, veja a caixa de spam. Se você já tinha
          conta com este email,{' '}
          <Link to="/login" className="font-semibold underline underline-offset-4">
            entre aqui
          </Link>
          .
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Grátis para publicar seu primeiro cardápio.">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            type="email"
            name="email"
            label="Email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
          <Input
            type="password"
            name="password"
            label="Senha"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ao criar a conta, você aceita os{' '}
            <Link to="/termos" className="underline underline-offset-4">
              Termos de uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" className="underline underline-offset-4">
              Política de privacidade
            </Link>
            .
          </p>
          <Button type="submit" className="w-full py-3 text-base" loading={loading} disabled={loading}>
            Criar conta
          </Button>
        </form>
        <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
          Já tem conta?{' '}
          <Link
            to="/login"
            className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
          >
            Entrar
          </Link>
        </p>
    </AuthLayout>
  )
}
