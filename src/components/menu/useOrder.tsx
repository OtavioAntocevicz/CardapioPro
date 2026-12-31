import type { MenuProduct } from '@/components/menu/sections'
import { Quantity } from '@/components/menu/Quantity'
import type { useCart } from '@/hooks/useCart'
import { formatPrice } from '@/utils/format'
import type { OpenStatus } from '@/utils/openingHours'
import { ORDER_TYPES, orderMessage, orderTotal, PAYMENT_METHODS, type OrderDetails } from '@/utils/order'
import { whatsappUrl } from '@/utils/phone'
import { smallPhoto } from '@/utils/photo'
import { MessageCircle } from 'lucide-react'
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

type UseOrderOptions = {
  restaurant: { name: string; whatsapp: string | null; delivery_enabled: boolean }
  products: MenuProduct[]
  cart: ReturnType<typeof useCart>
  status: OpenStatus | null
  preview: boolean
}

/** Conteúdo e rodapé do pedido. O envio só abre a conversa: quem confirma é o restaurante. */
export function useOrder({ restaurant, products, cart, status, preview }: UseOrderOptions): {
  body: ReactNode
  footer: ReactNode
} {
  const [details, setDetails] = useState<OrderDetails>({
    type: 'table',
    name: '',
    place: '',
    payment: PAYMENT_METHODS[0],
    note: '',
  })
  const [error, setError] = useState<'name' | 'place' | null>(null)
  /** Texto enviado, enquanto o pedido continuar igual a ele. */
  const [sentText, setSentText] = useState<string | null>(null)
  const id = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const placeRef = useRef<HTMLInputElement>(null)

  const { lines } = cart
  const photos = new Map(products.map((p) => [p.id, p.image_url]))
  const text = orderMessage(restaurant.name, lines, details)
  const sent = sentText === text && lines.length > 0
  const closed = status !== null && !status.open
  const total = formatPrice(orderTotal(lines))
  const url = restaurant.whatsapp ? whatsappUrl(restaurant.whatsapp, text) : null

  const set = (patch: Partial<OrderDetails>) => {
    setDetails((d) => ({ ...d, ...patch }))
    setError(null)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (closed || lines.length === 0) return
    if (!details.name.trim()) {
      setError('name')
      nameRef.current?.focus()
      return
    }
    if (details.type === 'delivery' && !details.place.trim()) {
      setError('place')
      placeRef.current?.focus()
      return
    }
    if (!preview && url) window.open(url, '_blank', 'noopener')
    setSentText(text)
  }

  const options = (
    legend: string,
    key: 'type' | 'payment',
    list: { id: string; label: string }[],
    onPick: (value: string) => void,
  ) => (
    <fieldset className="menu-group">
      <legend>{legend}</legend>
      <div className="menu-options">
        {list.map((o) => (
          <label key={o.id}>
            <input
              type="radio"
              className="sr-only"
              name={`${id}-${key}`}
              checked={details[key] === o.id}
              onChange={() => onPick(o.id)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  )

  if (lines.length === 0) {
    return {
      body: <p className="menu-note">Nada aqui ainda. Toque no + de um prato para começar.</p>,
      footer: null,
    }
  }

  const totalText = (
    <p>
      <span>Total</span>
      <strong className="tabular-nums">{total}</strong>
    </p>
  )

  if (sent) {
    return {
      body: (
        <div role="status">
          <p className="menu-note">
            {preview
              ? 'No cardápio de verdade, o WhatsApp do restaurante abre com esta mensagem:'
              : 'O WhatsApp do restaurante abriu com esta mensagem. Falta só tocar em enviar:'}
          </p>
          <div className="menu-message">{text.replaceAll('*', '')}</div>
          <p className="menu-note">O pedido vale quando o restaurante responder.</p>
          {!preview && url ? (
            <a className="menu-link inline-flex items-center" href={url} target="_blank" rel="noopener noreferrer">
              Abrir o WhatsApp de novo
            </a>
          ) : null}
          <button type="button" className="menu-link block" onClick={cart.clear}>
            Começar outro pedido
          </button>
        </div>
      ),
      footer: (
        <>
          {totalText}
          <button type="button" className="menu-go" onClick={() => setSentText(null)}>
            Editar pedido
          </button>
        </>
      ),
    }
  }

  return {
    body: (
      <form id={`${id}-form`} onSubmit={submit} noValidate>
        <ul>
          {lines.map((l) => {
            const photo = photos.get(l.id)
            return (
              <li key={l.id} className="menu-line">
                {photo ? <img src={smallPhoto(photo)} alt="" /> : null}
                <div>
                  <strong>{l.name}</strong>
                  <span className="tabular-nums">{formatPrice(orderTotal([l]))}</span>
                </div>
                <Quantity name={l.name} quantity={l.quantity} onChange={(q) => cart.setQuantity(l.id, q)} />
              </li>
            )
          })}
        </ul>
        {options(
          'Como você quer receber?',
          'type',
          ORDER_TYPES.filter((t) => t.id !== 'delivery' || restaurant.delivery_enabled),
          (type) => set({ type: type as OrderDetails['type'], place: '' }),
        )}
        <label className="menu-field">
          <span>Seu nome</span>
          <input
            ref={nameRef}
            type="text"
            autoComplete="given-name"
            maxLength={80}
            required
            aria-invalid={error === 'name'}
            aria-describedby={error === 'name' ? `${id}-error` : undefined}
            value={details.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>
        {error === 'name' ? (
          <p id={`${id}-error`} className="menu-error" role="alert">
            Escreva seu nome para o restaurante saber de quem é.
          </p>
        ) : null}
        {details.type !== 'pickup' ? (
          <label className="menu-field">
            <span>{details.type === 'delivery' ? 'Endereço de entrega' : 'Número da mesa, se souber'}</span>
            <input
              ref={placeRef}
              type="text"
              autoComplete={details.type === 'delivery' ? 'street-address' : 'off'}
              maxLength={details.type === 'delivery' ? 200 : 20}
              required={details.type === 'delivery'}
              aria-invalid={error === 'place'}
              aria-describedby={error === 'place' ? `${id}-error` : undefined}
              value={details.place}
              onChange={(e) => set({ place: e.target.value })}
            />
          </label>
        ) : null}
        {error === 'place' ? (
          <p id={`${id}-error`} className="menu-error" role="alert">
            Escreva a rua, o número e o bairro.
          </p>
        ) : null}
        {details.type === 'delivery' ? (
          <p className="menu-note">O restaurante confirma a taxa de entrega na conversa.</p>
        ) : null}
        {options(
          'Pagamento',
          'payment',
          PAYMENT_METHODS.map((p) => ({ id: p, label: p })),
          (payment) => set({ payment }),
        )}
        <label className="menu-field">
          <span>Observação, se quiser</span>
          <input
            type="text"
            placeholder="Ex.: sem cebola"
            maxLength={300}
            value={details.note}
            onChange={(e) => set({ note: e.target.value })}
          />
        </label>
        <button type="button" className="menu-link mt-2" onClick={cart.clear}>
          Esvaziar pedido
        </button>
      </form>
    ),
    footer: (
      <>
        {totalText}
        {closed ? (
          <p className="text-right" role="status">
            <b>Fechado agora</b>
            <span>Seu pedido fica guardado</span>
          </p>
        ) : (
          <button type="submit" form={`${id}-form`} className="menu-go">
            <MessageCircle size={20} aria-hidden />
            Enviar
          </button>
        )}
      </>
    ),
  }
}
