import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { deleteAccount, resendConfirmation, sendPasswordReset } from '@/services/admin'
import { showToast } from '@/store/toastStore'
import type { AdminAccount } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

export function AccountActions({ account: a }: { account: AdminAccount }) {
  const qc = useQueryClient()
  const [deleting, setDeleting] = useState(false)
  const [typed, setTyped] = useState('')

  const reset = useMutation({
    mutationFn: () => sendPasswordReset(a.email),
    onSuccess: () => showToast('Link de nova senha enviado'),
  })
  const confirm = useMutation({
    mutationFn: () => resendConfirmation(a.email),
    onSuccess: () => showToast('Email de confirmação enviado'),
  })
  const remove = useMutation({
    mutationFn: () => deleteAccount(a.id),
    onSuccess: () => {
      showToast('Conta excluída')
      return qc.invalidateQueries()
    },
  })
  const error = reset.error ?? confirm.error ?? remove.error
  const names = a.restaurants.map((r) => r.name).join(', ')

  return (
    <div className="w-full rounded-3xl bg-paper p-5">
      {deleting ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            remove.mutate()
          }}
        >
          <p className="mb-4 max-w-[70ch] [overflow-wrap:anywhere]">
            <strong>Excluir {a.email}?</strong>{' '}
            {names ? `${names} sai do ar, com cardápio, fotos e histórico. ` : ''}
            Não dá para desfazer.
          </p>
          <Input
            label="Digite o email da conta para confirmar"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="light" onClick={() => setDeleting(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={remove.isPending}
              disabled={typed.trim().toLowerCase() !== a.email.toLowerCase()}
            >
              Excluir conta
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="light" loading={reset.isPending} onClick={() => reset.mutate()}>
            Enviar link de nova senha
          </Button>
          {a.email_confirmed ? null : (
            <Button variant="light" loading={confirm.isPending} onClick={() => confirm.mutate()}>
              Reenviar confirmação
            </Button>
          )}
          <Button variant="light" onClick={() => setDeleting(true)}>
            Excluir conta
          </Button>
        </div>
      )}
      {error ? (
        <p className="field-error" role="alert">
          {errorMessage(error, 'Não deu certo. Tente de novo.')}
        </p>
      ) : null}
    </div>
  )
}
