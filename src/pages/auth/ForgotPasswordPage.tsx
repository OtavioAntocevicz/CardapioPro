import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { RESET_PASSWORD_PATH } from '@/config/routes'
import { AuthLayout } from '@/layouts/AuthLayout'
import { getSupabase } from '@/services/supabase'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const address = email.trim().toLowerCase()
    const { error: err } = await getSupabase().auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}${RESET_PASSWORD_PATH}`,
    })
    setLoading(false)
    if (err) {
      setError(
        err.status === 429
          ? 'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.'
          : 'Não foi possível enviar o email. Tente de novo em instantes.',
      )
      return
    }
    setSentTo(address)
  }

  return (
    <AuthLayout
      title={sentTo ? 'Confira seu email' : 'Recuperar senha'}
      subtitle={
        sentTo
          ? // Não confirma se a conta existe.
            `Se houver uma conta com ${sentTo}, o link para criar uma nova senha chega em alguns minutos. Olhe também o spam.`
          : 'Informe o email da conta. Enviaremos um link para criar uma nova senha.'
      }
    >
      {sentTo ? (
        <Button type="button" variant="secondary" onClick={() => setSentTo(null)}>
          Usar outro email
        </Button>
      ) : (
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
          {error ? (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"
            >
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full py-3 text-base" loading={loading}>
            Enviar link
          </Button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link
          to="/login"
          className="font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
        >
          Voltar para entrar
        </Link>
      </p>
    </AuthLayout>
  )
}
