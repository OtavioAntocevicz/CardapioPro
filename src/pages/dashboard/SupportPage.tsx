import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Field'
import { PageError } from '@/components/ui/PageState'
import { Spinner } from '@/components/ui/Spinner'
import { TICKET_STATUS } from '@/data/tickets'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { createSupportNotification, fetchMySupportNotifications } from '@/services/supportNotifications'
import { showToast } from '@/store/toastStore'
import { formatDateTime } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { formatPhone, parsePhone } from '@/utils/phone'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'

export function SupportPage() {
  const restaurant = useMyRestaurant()
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['my-support-notifications'], queryFn: fetchMySupportNotifications })
  const [message, setMessage] = useState('')
  const [whatsapp, setWhatsapp] = useState(restaurant.whatsapp ? formatPhone(restaurant.whatsapp) : '')
  const [touched, setTouched] = useState(false)
  const messageError = touched && !message.trim() ? 'Escreva a mensagem antes de enviar.' : null
  const whatsappError = touched && !parsePhone(whatsapp) ? 'Escreva o DDD e o número.' : null

  const send = useMutation({
    mutationFn: () =>
      createSupportNotification({
        restaurantId: restaurant.id,
        requestType: 'support',
        contactWhatsapp: whatsapp,
        message,
      }),
    onSuccess: () => {
      setMessage('')
      setTouched(false)
      showToast('Mensagem enviada')
      return qc.invalidateQueries({ queryKey: ['my-support-notifications'] })
    },
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (message.trim() && parsePhone(whatsapp)) send.mutate()
  }

  return (
    <div className="bento">
      <section className="card [--c:6]">
        <h1 className="text-[34px]">Precisa de ajuda?</h1>
        <p className="mb-5 mt-2 text-muted">Conte o que aconteceu. A resposta vai pelo WhatsApp.</p>
        <form className="grid gap-[18px]" onSubmit={submit} noValidate>
          <Textarea
            label="Mensagem"
            rows={5}
            maxLength={2000}
            placeholder="Ex.: não consigo trocar a foto de um prato"
            value={message}
            error={messageError}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Input
            label="WhatsApp para resposta"
            type="tel"
            autoComplete="tel"
            placeholder="(11) 99999-9999"
            value={whatsapp}
            error={whatsappError}
            onChange={(e) => setWhatsapp(e.target.value)}
          />
          {send.isError ? (
            <p className="field-error mt-0" role="alert">
              {errorMessage(send.error, 'Não deu para enviar. Tente de novo.')}
            </p>
          ) : null}
          <Button type="submit" size="xl" loading={send.isPending}>
            Enviar mensagem
          </Button>
        </form>
      </section>

      <section className="card [--c:6]">
        <h2>Suas mensagens</h2>
        {list.isPending ? <Spinner /> : null}
        {list.isError ? <PageError error={list.error} onRetry={() => void list.refetch()} /> : null}
        {list.data?.length === 0 ? (
          <p className="mt-2.5 text-muted">As mensagens que você enviar aparecem aqui, com o andamento.</p>
        ) : null}
        <ul>
          {list.data?.map((t) => (
            <li key={t.id} className="mt-3 flex items-start justify-between gap-4 border-t border-line pt-4">
              <p className="min-w-0">
                <strong className="block whitespace-pre-line [overflow-wrap:anywhere]">{t.message}</strong>
                <span className="text-muted tabular-nums">{formatDateTime(t.created_at)}</span>
              </p>
              <span className={`tag ${TICKET_STATUS[t.status].className}`}>{TICKET_STATUS[t.status].label}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
