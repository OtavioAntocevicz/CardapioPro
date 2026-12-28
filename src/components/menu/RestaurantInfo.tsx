import type { PublicRestaurant } from '@/types/database'
import type { MenuTone } from '@/utils/menuTheme'
import { dayText, WEEKDAYS, type OpeningHours, type OpenStatus } from '@/utils/openingHours'
import { formatPhone, whatsappUrl } from '@/utils/phone'
import { ChevronDown, MapPin, MessageCircle, Phone } from 'lucide-react'

type RestaurantInfoProps = {
  restaurant: PublicRestaurant
  hours: OpeningHours | null
  status: OpenStatus | null
  today: number
  tone: MenuTone
}

const linkClass =
  'inline-flex min-h-9 items-center gap-2 underline decoration-current/40 underline-offset-4 hover:decoration-current'

/** Endereço, telefone e horário. Não aparece quando o restaurante não preencheu nada. */
export function RestaurantInfo({ restaurant, hours, status, today, tone }: RestaurantInfoProps) {
  const { address, phone, whatsapp } = restaurant
  if (!address && !phone && !whatsapp && !hours) return null

  return (
    <section
      className="mx-auto max-w-2xl px-4 pt-4 text-[15px]"
      aria-label="Contato e horário"
      style={{ color: tone.text }}
    >
      {hours && status ? (
        <details className="group">
          <summary className="flex min-h-9 w-fit cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-current"
              style={{ backgroundColor: status.open ? 'currentColor' : 'transparent' }}
              aria-hidden
            />
            {status.text}
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <table className="mb-3 mt-1">
            <caption className="sr-only">Horário de funcionamento</caption>
            <tbody>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <tr key={d} className={d === today ? 'font-bold' : 'opacity-80'}>
                  <th scope="row" className="py-0.5 pr-6 text-left font-[inherit]">
                    {WEEKDAYS[d]}
                  </th>
                  <td className="tabular-nums">{dayText(hours[d])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ) : null}
      <div className="flex flex-wrap gap-x-5">
        {address ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
            target="_blank"
            rel="noreferrer noopener"
            className={linkClass}
          >
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            {address}
          </a>
        ) : null}
        {whatsapp ? (
          <a href={whatsappUrl(whatsapp)} target="_blank" rel="noreferrer noopener" className={linkClass}>
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
            <span className="sr-only">WhatsApp</span>
            {formatPhone(whatsapp)}
          </a>
        ) : null}
        {phone && phone !== whatsapp ? (
          <a href={`tel:+55${phone}`} className={linkClass}>
            <Phone className="h-4 w-4 shrink-0" aria-hidden />
            <span className="sr-only">Telefone</span>
            {formatPhone(phone)}
          </a>
        ) : null}
      </div>
    </section>
  )
}
