import { OpeningHoursEditor } from '@/components/OpeningHoursEditor'
import { buttonClass } from '@/components/ui/buttonClass'
import { Input, Select } from '@/components/ui/Field'
import { SaveBar } from '@/components/ui/SaveBar'
import { SwitchRow } from '@/components/ui/Switch'
import { getPlanLimits } from '@/config/planLimits'
import { useAuthStore } from '@/store/authStore'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { updateMyRestaurant } from '@/services/restaurants'
import { showToast } from '@/store/toastStore'
import type { Restaurant } from '@/types/database'
import { errorMessage } from '@/utils/errors'
import { openingHoursError, parseOpeningHours, TIME_ZONES, type OpeningHours } from '@/utils/openingHours'
import { formatPhone, parsePhone } from '@/utils/phone'
import { isValidSlug } from '@/utils/slug'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const CLOSED_WEEK: OpeningHours = [[], [], [], [], [], [], []]

const formFrom = (r: Restaurant) => ({
  name: r.name,
  slug: r.slug,
  address: r.address ?? '',
  whatsapp: r.whatsapp ? formatPhone(r.whatsapp) : '',
  phone: r.phone ? formatPhone(r.phone) : '',
  hours: parseOpeningHours(r.opening_hours) ?? CLOSED_WEEK,
  timeZone: r.time_zone,
  orders: r.orders_enabled,
  delivery: r.delivery_enabled,
})
type Form = ReturnType<typeof formFrom>
type Errors = Partial<Record<keyof Form, string>>

export function RestaurantPage() {
  const restaurant = useMyRestaurant()
  const email = useAuthStore((s) => s.session?.user.email)
  const qc = useQueryClient()
  const allowOrders = getPlanLimits(restaurant).allowOrders
  const [saved, setSaved] = useState(() => formFrom(restaurant))
  const [form, setForm] = useState(saved)
  const [errors, setErrors] = useState<Errors>({})
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)

  function set(patch: Partial<Form>) {
    setForm((f) => ({ ...f, ...patch }))
    setErrors({})
  }

  const mutation = useMutation({
    mutationFn: (patch: Parameters<typeof updateMyRestaurant>[1]) => updateMyRestaurant(restaurant.id, patch),
    onSuccess: (next) => {
      qc.setQueryData(['my-restaurant'], next)
      void qc.invalidateQueries({ queryKey: ['public-restaurant'] })
      setSaved(formFrom(next))
      setForm(formFrom(next))
      showToast('Alterações salvas')
    },
    onError: (err) => {
      if ((err as { code?: string }).code === '23505') {
        setErrors({ slug: 'Este link já está em uso. Escolha outro.' })
      } else {
        showToast(errorMessage(err, 'Não deu para salvar. Tente de novo.'))
      }
    },
  })

  function save() {
    const phone = parsePhone(form.phone)
    const whatsapp = parsePhone(form.whatsapp)
    const found: Errors = {}
    if (!form.name.trim()) found.name = 'Escreva o nome do restaurante.'
    if (!isValidSlug(form.slug)) found.slug = 'Use de 2 a 80 letras sem acento, números e hífens.'
    if (form.phone.trim() && !phone) found.phone = 'Escreva o DDD e o número.'
    if (form.whatsapp.trim() && !whatsapp) found.whatsapp = 'Escreva o DDD e o número.'
    else if (allowOrders && form.orders && !whatsapp) found.whatsapp = 'Escreva o WhatsApp que vai receber os pedidos.'
    const hoursProblem = openingHoursError(form.hours)
    if (hoursProblem) found.hours = hoursProblem
    setErrors(found)
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() =>
        document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      )
      return
    }
    mutation.mutate({
      name: form.name.trim(),
      slug: form.slug,
      address: form.address.trim() || null,
      phone,
      whatsapp,
      opening_hours: form.hours.some((d) => d.length > 0) ? form.hours : null,
      time_zone: form.timeZone,
      orders_enabled: form.orders,
      delivery_enabled: form.delivery,
    })
  }

  return (
    <>
      <div className="bento">
        <section className="card [--c:5]">
          <h1 className="mb-5 text-[34px]">Restaurante</h1>
          <div className="grid gap-[18px]">
            <Input
              label="Nome"
              maxLength={80}
              value={form.name}
              error={errors.name}
              onChange={(e) => set({ name: e.target.value })}
            />
            <Input
              label="Final do link"
              maxLength={80}
              autoCapitalize="none"
              spellCheck={false}
              hint="Se mudar, o link e o QR Code antigos deixam de abrir."
              value={form.slug}
              error={errors.slug}
              onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
            />
            <Input
              label="Endereço"
              autoComplete="street-address"
              maxLength={200}
              placeholder="Rua, número, bairro e cidade"
              value={form.address}
              onChange={(e) => set({ address: e.target.value })}
            />
            <Input
              label="WhatsApp"
              type="tel"
              placeholder="(11) 99999-9999"
              value={form.whatsapp}
              error={errors.whatsapp}
              onChange={(e) => set({ whatsapp: e.target.value })}
            />
            <Input
              label="Telefone para ligar"
              type="tel"
              placeholder="(11) 3333-4444"
              value={form.phone}
              error={errors.phone}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </div>
        </section>

        <div className="stack [--c:7]">
          <section className="card">
            <OpeningHoursEditor value={form.hours} onChange={(hours) => set({ hours })} />
            {errors.hours ? (
              <p className="field-error" role="alert">
                {errors.hours}
              </p>
            ) : null}
            <p className="mb-4 mt-3 text-muted">
              Se fecha depois da meia-noite, coloque a hora mesmo assim, como 18:00 às 02:00.
            </p>
            <Select label="Fuso horário" value={form.timeZone} onChange={(e) => set({ timeZone: e.target.value })}>
              {TIME_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </Select>
          </section>

          <section className="card">
            <h2>Pedidos</h2>
            {allowOrders ? (
              <div className="mt-2">
                <SwitchRow
                  title="Receber pelo WhatsApp"
                  hint="O cliente escolhe os pratos e a mensagem chega escrita."
                  checked={form.orders}
                  onChange={(orders) => set({ orders })}
                />
                <SwitchRow
                  title="Fazemos entrega"
                  hint="A opção Entrega aparece no pedido."
                  checked={form.delivery}
                  disabled={!form.orders}
                  onChange={(delivery) => set({ delivery })}
                />
              </div>
            ) : (
              <>
                <p className="mb-4 mt-2.5">
                  No Free o cliente vê o cardápio e liga ou chama. No Pro ele monta o pedido e manda pronto.
                </p>
                <Link to="/app/plano" className={buttonClass('flame')}>
                  Ver o Pro
                </Link>
              </>
            )}
          </section>

          <section className="card">
            <h2>Conta</h2>
            <p className="mt-2.5 [overflow-wrap:anywhere]">Você entrou como {email}.</p>
            <p className="mt-2 text-muted">
              Para excluir a conta, peça pelo{' '}
              <Link to="/app/suporte" className="text-link">
                Suporte
              </Link>
              . Apagamos o acesso, o restaurante, os cardápios e as fotos, e não dá para desfazer.
            </p>
          </section>
        </div>
      </div>
      {dirty ? (
        <SaveBar
          saving={mutation.isPending}
          onSave={save}
          onDiscard={() => {
            setForm(saved)
            setErrors({})
          }}
        />
      ) : null}
    </>
  )
}
