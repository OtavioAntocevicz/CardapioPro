import { OpeningHoursEditor } from '@/components/dashboard/OpeningHoursEditor'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { getPlanLimits } from '@/config/planLimits'
import { updateMyRestaurantContact } from '@/services/restaurants'
import type { Restaurant } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { openingHoursError, parseOpeningHours, TIME_ZONES, type OpeningHours } from '@/utils/openingHours'
import { formatPhone, parsePhone } from '@/utils/phone'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

const CLOSED_WEEK: OpeningHours = [[], [], [], [], [], [], []]

export function RestaurantContactForm({ restaurant }: { restaurant: Restaurant }) {
  const qc = useQueryClient()
  const allowOrders = getPlanLimits(restaurant).allowOrders
  const [address, setAddress] = useState(restaurant.address ?? '')
  const [phone, setPhone] = useState(restaurant.phone ? formatPhone(restaurant.phone) : '')
  const [whatsapp, setWhatsapp] = useState(restaurant.whatsapp ? formatPhone(restaurant.whatsapp) : '')
  const [hours, setHours] = useState(parseOpeningHours(restaurant.opening_hours) ?? CLOSED_WEEK)
  const [timeZone, setTimeZone] = useState(restaurant.time_zone)
  const [ordersEnabled, setOrdersEnabled] = useState(restaurant.orders_enabled)
  const [deliveryEnabled, setDeliveryEnabled] = useState(restaurant.delivery_enabled)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (contact: Parameters<typeof updateMyRestaurantContact>[1]) =>
      updateMyRestaurantContact(restaurant.id, contact),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-restaurant'] })
      qc.invalidateQueries({ queryKey: ['public-restaurant'] })
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.reset()
    const phoneDigits = parsePhone(phone)
    const whatsappDigits = parsePhone(whatsapp)
    const problem =
      (phone.trim() && !phoneDigits && 'Telefone inválido. Informe o DDD e o número.') ||
      (whatsapp.trim() && !whatsappDigits && 'WhatsApp inválido. Informe o DDD e o número.') ||
      (allowOrders && ordersEnabled && !whatsappDigits && 'Informe o WhatsApp que vai receber os pedidos.') ||
      openingHoursError(hours)
    setError(problem || null)
    if (problem) return

    mutation.mutate({
      address: address.trim() || null,
      phone: phoneDigits,
      whatsapp: whatsappDigits,
      opening_hours: hours.some((d) => d.length > 0) ? hours : null,
      time_zone: timeZone,
      orders_enabled: ordersEnabled,
      delivery_enabled: deliveryEnabled,
    })
  }

  const message = error ?? (mutation.isError ? errorMessage(mutation.error, 'Não foi possível salvar.') : null)

  return (
    <Card className="mt-6">
      <form onSubmit={handleSubmit} className="space-y-8">
        <section>
          <h2 className="text-xl font-bold">Contato</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-400">
            Aparece no topo do cardápio para qualquer visitante. Deixe em branco o que não quiser mostrar.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Endereço"
                name="address"
                autoComplete="street-address"
                maxLength={200}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rua, número, bairro e cidade"
              />
            </div>
            <Input
              label="WhatsApp"
              name="whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(11) 99999-9999"
            />
            <Input
              label="Telefone para ligar"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 3333-4444"
            />
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">Horário de funcionamento</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-400">
            O cardápio mostra se você está aberto agora. Se fecha depois da meia-noite, coloque a hora mesmo
            assim: 18:00 às 02:00.
          </p>
          <div className="mt-2">
            <OpeningHoursEditor value={hours} onChange={setHours} />
          </div>
          <div className="mt-2 sm:max-w-sm">
            <Select
              label="Fuso horário"
              name="time-zone"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            >
              {TIME_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </Select>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">Pedidos pelo WhatsApp</h2>
          {allowOrders ? (
            <>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                O cliente escolhe os pratos no cardápio e o pedido chega escrito na sua conversa. Você combina o
                pagamento e a entrega por lá. Fora do horário, o envio fica bloqueado.
              </p>
              <div className="mt-3 space-y-2">
                <label className="flex w-fit cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-600"
                    checked={ordersEnabled}
                    onChange={(e) => setOrdersEnabled(e.target.checked)}
                  />
                  Receber pedidos pelo WhatsApp
                </label>
                <label className={`flex w-fit items-center gap-2.5 ${ordersEnabled ? 'cursor-pointer' : 'opacity-50'}`}>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-600"
                    disabled={!ordersEnabled}
                    checked={deliveryEnabled}
                    onChange={(e) => setDeliveryEnabled(e.target.checked)}
                  />
                  Fazemos entrega
                </label>
              </div>
            </>
          ) : (
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Disponível no plano Pro.{' '}
              <Link to="/app/plans" className="font-semibold underline underline-offset-4">
                Ver planos
              </Link>
            </p>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {message ? (
            <p className="text-red-700 dark:text-red-300" role="alert">
              {message}
            </p>
          ) : mutation.isSuccess ? (
            <p className="text-emerald-700 dark:text-emerald-300" role="status">
              Contato e horário salvos.
            </p>
          ) : null}
          <Button type="submit" loading={mutation.isPending}>
            Salvar contato e horário
          </Button>
        </div>
      </form>
    </Card>
  )
}
