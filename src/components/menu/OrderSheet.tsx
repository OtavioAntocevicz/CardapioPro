import { QuantityControl } from '@/components/menu/QuantityControl'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import type { PublicRestaurant } from '@/types/database'
import { formatPrice } from '@/utils/format'
import { HOUSE_TONES } from '@/utils/menuTheme'
import type { OpenStatus } from '@/utils/openingHours'
import {
  ORDER_TYPES,
  orderMessage,
  orderTotal,
  PAYMENT_METHODS,
  type OrderLine,
  type OrderType,
} from '@/utils/order'
import { whatsappUrl } from '@/utils/phone'
import { useThemeStore } from '@/store/themeStore'
import { X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type OrderSheetProps = {
  restaurant: PublicRestaurant
  lines: OrderLine[]
  status: OpenStatus | null
  onQuantity: (id: string, quantity: number) => void
  onClear: () => void
  onClose: () => void
}

/** Revisão do pedido. O envio só abre a conversa: quem confirma é o restaurante. */
export function OrderSheet({ restaurant, lines, status, onQuantity, onClear, onClose }: OrderSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const tone = HOUSE_TONES[useThemeStore((s) => s.theme)]
  const [type, setType] = useState<OrderType>('pickup')
  const [name, setName] = useState('')
  const [place, setPlace] = useState('')
  const [payment, setPayment] = useState(PAYMENT_METHODS[0])
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const closed = status !== null && !status.open
  const types = ORDER_TYPES.filter((t) => t.id !== 'delivery' || restaurant.delivery_enabled)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (closed || lines.length === 0) return
    const text = orderMessage(restaurant.name, lines, { type, name, place, payment, note })
    window.open(whatsappUrl(restaurant.whatsapp!, text), '_blank', 'noopener')
    setSent(true)
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      aria-labelledby="order-title"
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-white p-0 font-sans text-slate-900 backdrop:bg-black/60 sm:m-auto sm:max-w-lg sm:rounded-2xl dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="order-title" className="text-2xl font-bold">
            Seu pedido
          </h2>
          <button
            type="button"
            className="-mr-2 rounded-lg p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={onClose}
            aria-label="Fechar pedido"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {lines.length === 0 ? (
          <p className="py-8">Nenhum prato no pedido. Volte ao cardápio e toque em Adicionar.</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{l.name}</p>
                    <p className="tabular-nums text-slate-600 dark:text-slate-400">
                      {formatPrice(orderTotal([l]))}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <QuantityControl
                      name={l.name}
                      quantity={l.quantity}
                      tone={tone}
                      onChange={(q) => onQuantity(l.id, q)}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-baseline gap-2 border-t border-slate-200 pt-3 text-lg font-bold dark:border-slate-800">
              <span>Total</span>
              <span className="menu-leader" aria-hidden />
              <span className="tabular-nums">{formatPrice(orderTotal(lines))}</span>
            </div>
            {type === 'delivery' ? (
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                A taxa de entrega é confirmada pelo restaurante.
              </p>
            ) : null}

            <fieldset className="mt-6">
              <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Como você quer receber?
              </legend>
              <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-2">
                {types.map((t) => (
                  <label
                    key={t.id}
                    className="flex h-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold has-checked:border-brand-600 has-checked:bg-brand-600 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-500 dark:border-slate-600"
                  >
                    <input
                      type="radio"
                      name="order-type"
                      className="sr-only"
                      checked={type === t.id}
                      onChange={() => {
                        setType(t.id)
                        setPlace('')
                      }}
                    />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-4 space-y-4">
              <Input
                label="Seu nome"
                name="order-name"
                autoComplete="given-name"
                required
                maxLength={80}
                className="text-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {type === 'delivery' ? (
                <Input
                  label="Endereço de entrega"
                  name="order-address"
                  autoComplete="street-address"
                  required
                  maxLength={200}
                  className="text-base"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  placeholder="Rua, número, complemento e bairro"
                />
              ) : null}
              {type === 'table' ? (
                <Input
                  label="Número da mesa (opcional)"
                  name="order-table"
                  maxLength={20}
                  className="text-base"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                />
              ) : null}
              <Select
                label="Pagamento"
                name="order-payment"
                className="text-base"
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
              >
                {PAYMENT_METHODS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
              <Textarea
                label="Observação (opcional)"
                name="order-note"
                rows={2}
                maxLength={300}
                className="min-h-16 text-base"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex.: sem cebola, troco para R$ 50"
              />
            </div>

            {closed ? (
              <p className="mt-5 rounded-lg bg-mustard-300 px-4 py-3 text-brand-950" role="status">
                {status.text}. O pedido fica guardado aqui até lá.
              </p>
            ) : null}
            {sent ? (
              <p className="mt-5 rounded-lg bg-brand-50 px-4 py-3 text-brand-900 dark:bg-brand-900 dark:text-brand-50" role="status">
                Agora toque em enviar no WhatsApp. O pedido vale quando o restaurante responder.
              </p>
            ) : null}
            <Button type="submit" className="mt-5 w-full py-3.5 text-base" disabled={closed}>
              {sent ? 'Abrir o WhatsApp de novo' : 'Enviar pelo WhatsApp'}
            </Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={onClear}>
              Esvaziar pedido
            </Button>
          </form>
        )}
      </div>
    </dialog>
  )
}
