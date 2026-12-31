import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Input } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/Spinner'
import { AuthLayout } from '@/layouts/AuthLayout'
import { verifyActiveAuthenticator } from '@/services/mfa'
import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { errorMessage } from '@/utils/errors'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

/** O link do email abre uma sessão temporária; sem ela, o link expirou ou já foi usado. */
export function ResetPasswordPage() {
  const user = useAuthStore((s) => s.user)
  const initialized = useAuthStore((s) => s.initialized)
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  /** `null` até o Supabase exigir o autenticador, que só o administrador usa. */
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!initialized) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!user) {
    return (
      <AuthLayout
        title="Link expirado"
        subtitle="Este link já foi usado ou passou da validade. Peça outro para criar a nova senha."
      >
        <Link to="/recuperar-senha" className={buttonClass('primary', '', 'xl')}>
          Pedir novo link
        </Link>
      </AuthLayout>
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.')
      return
    }
    if (password !== confirmation) {
      setError('As senhas não são iguais.')
      return
    }
    setLoading(true)
    if (code !== null) {
      try {
        await verifyActiveAuthenticator(code)
      } catch (err) {
        setLoading(false)
        setError(errorMessage(err, 'Não deu para conferir o código. Tente de novo.'))
        return
      }
    }
    const { error: err } = await getSupabase().auth.updateUser({ password })
    setLoading(false)
    if (err?.code === 'insufficient_aal') {
      setCode('')
      setError('Digite também o código do autenticador.')
      return
    }
    if (err) {
      setError(
        err.code === 'same_password'
          ? 'A nova senha precisa ser diferente da atual.'
          : err.code === 'weak_password'
            ? 'Senha fraca. Use mais caracteres, misturando letras e números.'
            : 'Não foi possível salvar a senha. Peça um novo link e tente de novo.',
      )
      return
    }
    navigate('/app', { replace: true })
  }

  return (
    <AuthLayout title="Nova senha" subtitle={`Conta: ${user.email ?? ''}`}>
      <form onSubmit={handleSubmit} className="grid gap-[18px]">
        <Input
          type="password"
          name="password"
          label="Nova senha"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input
          type="password"
          name="confirmation"
          label="Repita a nova senha"
          autoComplete="new-password"
          required
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
        />
        {code !== null ? (
          <Input
            label="Código do autenticador"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
        ) : null}
        {error ? (
          <p role="alert" className="field-error">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="xl" loading={loading}>
          Salvar nova senha
        </Button>
      </form>
    </AuthLayout>
  )
}
