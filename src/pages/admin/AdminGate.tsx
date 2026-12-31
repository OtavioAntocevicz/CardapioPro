import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { PageError, PageLoading } from '@/components/ui/PageState'
import { useLogout } from '@/hooks/useLogout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { fetchAdminAccess, startAuthenticator, verifyAuthenticator } from '@/services/mfa'
import { errorMessage } from '@/utils/errors'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'

const LATER = 'cardapiopro:autenticador-depois'

/** Pede o código do autenticador antes da administração. O banco faz a mesma exigência. */
export function AdminGate({ children }: { children: ReactNode }) {
  const [later, setLater] = useState(() => sessionStorage.getItem(LATER) === '1')
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-access'],
    queryFn: fetchAdminAccess,
    refetchInterval: 5 * 60_000,
  })

  if (!data) return error ? <PageError error={error} onRetry={() => void refetch()} /> : <PageLoading />
  if (data.factorId && !data.ok) return <Challenge factorId={data.factorId} />
  if (!data.factorId && !later) {
    return (
      <Setup
        onLater={() => {
          sessionStorage.setItem(LATER, '1')
          setLater(true)
        }}
      />
    )
  }
  return children
}

function Challenge({ factorId }: { factorId: string }) {
  const logout = useLogout()
  return (
    <AuthLayout title="Código do autenticador" subtitle="Abra o aplicativo no celular e digite os 6 números.">
      <CodeForm factorId={factorId} action="Entrar" />
      <p className="mt-[18px]">
        <Button variant="quiet" onClick={() => void logout()}>
          Sair
        </Button>
      </p>
    </AuthLayout>
  )
}

function Setup({ onLater }: { onLater: () => void }) {
  const start = useMutation({ mutationFn: startAuthenticator })
  const app = start.data

  return (
    <AuthLayout
      title="Proteja a administração"
      subtitle="Além da senha, um código do seu celular. Ele é pedido ao entrar e a cada 48 horas."
    >
      {app ? (
        <>
          <ol className="mb-6 grid list-decimal gap-4 pl-5">
            <li>
              Abra o Google Authenticator, ou outro aplicativo de códigos, e leia a imagem.
              <img src={app.qrCode} alt="QR Code para o autenticador" width={200} height={200} className="mt-3 bg-white" />
            </li>
            <li>
              Está no próprio celular?{' '}
              <a href={app.uri} className="text-link">
                Abra no aplicativo
              </a>{' '}
              ou digite esta chave nele:
              <code className="mt-2 block select-all rounded-2xl bg-paper p-3 font-bold [overflow-wrap:anywhere]">
                {app.secret}
              </code>
            </li>
            <li>Digite abaixo os 6 números que aparecerem.</li>
          </ol>
          <CodeForm factorId={app.factorId} action="Ativar" />
        </>
      ) : (
        <Button size="xl" loading={start.isPending} onClick={() => start.mutate()}>
          Configurar autenticador
        </Button>
      )}
      {start.isError ? (
        <p className="field-error" role="alert">
          {errorMessage(start.error, 'Não deu para configurar. Tente de novo.')}
        </p>
      ) : null}
      <p className="mt-[18px]">
        <Button variant="quiet" onClick={onLater}>
          Agora não
        </Button>
      </p>
    </AuthLayout>
  )
}

function CodeForm({ factorId, action }: { factorId: string; action: string }) {
  const qc = useQueryClient()
  const [code, setCode] = useState('')
  const verify = useMutation({
    mutationFn: () => verifyAuthenticator(factorId, code),
    onSuccess: () => qc.invalidateQueries(),
    onError: () => setCode(''),
  })

  return (
    <form
      className="grid gap-[18px]"
      onSubmit={(e) => {
        e.preventDefault()
        verify.mutate()
      }}
    >
      <Input
        label="Código"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        title="6 números"
        maxLength={6}
        required
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        error={verify.isError ? errorMessage(verify.error, 'Não deu para conferir. Tente de novo.') : null}
      />
      <Button type="submit" size="xl" loading={verify.isPending}>
        {action}
      </Button>
    </form>
  )
}
