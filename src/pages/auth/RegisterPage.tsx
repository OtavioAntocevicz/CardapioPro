import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { AuthLayout } from '@/layouts/AuthLayout'
import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { parsePhone } from '@/utils/phone'
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

export function RegisterPage() {
  const user = useAuthStore((s) => s.user)
  const initialized = useAuthStore((s) => s.initialized)

  const [email, setEmail] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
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
    const phone = parsePhone(whatsapp)
    if (!phone) {
      setError('Escreva o WhatsApp com DDD, como (11) 99999-9999.')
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
      options: { emailRedirectTo: `${window.location.origin}/app`, data: { whatsapp: phone } },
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
          <Link to="/login" className="text-link">
            entre aqui
          </Link>
          .
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Criar conta" subtitle="Grátis para publicar seu primeiro cardápio.">
        <form onSubmit={handleSubmit} className="grid gap-[18px]">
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
            type="tel"
            name="tel"
            label="WhatsApp"
            hint="Para falarmos com você sobre a conta e o plano. Não aparece no cardápio."
            autoComplete="tel-national"
            placeholder="(11) 99999-9999"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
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
            <p role="alert" className="field-error">
              {error}
            </p>
          ) : null}
          <p className="text-muted">
            Ao criar a conta, você aceita os{' '}
            <Link to="/termos" className="text-link">
              Termos de uso
            </Link>{' '}
            e a{' '}
            <Link to="/privacidade" className="text-link">
              Política de privacidade
            </Link>
            .
          </p>
          <Button type="submit" size="xl" loading={loading} disabled={loading}>
            Criar conta
          </Button>
        </form>
        <p className="mt-[18px] flex flex-wrap gap-2">
          <Link
            to="/login"
            className="btn btn-quiet"
          >
            Já tenho conta
          </Link>
        </p>
    </AuthLayout>
  )
}
