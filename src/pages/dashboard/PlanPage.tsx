import { PlansComparisonTable } from '@/components/plans/PlansComparisonTable'
import { PlanNotice } from '@/components/PlanNotice'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Input } from '@/components/ui/Field'
import { Meter } from '@/components/ui/Meter'
import { PageError } from '@/components/ui/PageState'
import { Segmented } from '@/components/ui/Segmented'
import { effectivePlan, getPlanLimits } from '@/config/planLimits'
import { PLAN_MARKETING } from '@/data/plans'
import { useMyMenu } from '@/hooks/useMyMenu'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { createSupportNotification } from '@/services/supportNotifications'
import type { Plan } from '@/types/database'
import { formatDate } from '@/utils/date'
import { errorMessage } from '@/utils/errors'
import { formatPhone, parsePhone } from '@/utils/phone'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

const TEXT: Record<Plan, string> = {
  free: 'Seu cardápio está no ar. O Pro acrescenta mais pratos, QR Code nas mesas e o seu visual.',
  pro: 'QR Code e visual próprio estão liberados.',
  enterprise: 'Tudo do Pro, com limites maiores e até 3 restaurantes.',
}

export function PlanPage() {
  const restaurant = useMyRestaurant()
  const menu = useMyMenu(restaurant.id)
  const plan = effectivePlan(restaurant)
  const limits = getPlanLimits(restaurant)
  // O limite de categorias vale por cardápio; mostra o que tem mais.
  const categories = Math.max(
    0,
    ...menu.menus.map((m) => menu.categories.filter((c) => c.menu_id === m.id).length),
  )
  const usage = [
    { label: 'Pratos', value: menu.products.length, max: limits.maxProducts },
    { label: 'Categorias no cardápio', value: categories, max: limits.maxCategoriesPerMenu },
    { label: 'Cardápios', value: menu.menus.length, max: limits.maxMenus },
  ]
  const until = plan !== 'free' ? restaurant.current_period_end : null

  return (
    <>
      <PlanNotice restaurant={restaurant} />
      <div className="bento">
        <section className="card card-flame flex flex-col justify-between gap-6 [--c:7]">
          <div>
            <h1 className="text-[clamp(38px,5vw,64px)]">Plano {PLAN_MARKETING[plan].name}</h1>
            <p className="mt-3 max-w-[46ch] text-lg">
              {TEXT[plan]}
              {until ? ` Vale até ${formatDate(until)}.` : ''}
            </p>
          </div>
          {plan === 'enterprise' ? null : (
            <p className="big tabular-nums">
              {PLAN_MARKETING.pro.priceLabel} <small>por mês, no Pix</small>
            </p>
          )}
        </section>

        <section className="card [--c:5]">
          <h2>Seu uso</h2>
          {menu.error ? (
            <PageError error={menu.error} onRetry={menu.refetch} />
          ) : (
            usage.map((u) => (
              <div key={u.label} className="mt-5">
                <p className="flex justify-between tabular-nums">
                  <strong>{u.label}</strong>
                  <span>
                    {menu.isPending ? '' : `${u.value} de ${u.max}`}
                  </span>
                </p>
                <Meter label={u.label} value={u.value} max={u.max} />
              </div>
            ))
          )}
        </section>

        <PlanRequest />

        <section className="card [--c:7]">
          <h2 className="mb-[18px]">O que cada plano tem</h2>
          <PlansComparisonTable highlightPlan={plan} />
        </section>
      </div>
    </>
  )
}

function PlanRequest() {
  const restaurant = useMyRestaurant()
  const qc = useQueryClient()
  const current = effectivePlan(restaurant)
  const [wanted, setWanted] = useState<'pro' | 'enterprise'>(current === 'enterprise' ? 'enterprise' : 'pro')
  const [whatsapp, setWhatsapp] = useState(restaurant.whatsapp ? formatPhone(restaurant.whatsapp) : '')
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const name = PLAN_MARKETING[wanted].name
  const renewing = wanted === current

  const request = useMutation({
    mutationFn: () =>
      createSupportNotification({
        restaurantId: restaurant.id,
        requestType: 'plan',
        contactWhatsapp: whatsapp,
        message: renewing ? `Quero renovar o ${name} por mais um mês.` : `Quero assinar o ${name}.`,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-support-notifications'] }),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!parsePhone(whatsapp)) return setPhoneError('Escreva o DDD e o número.')
    request.mutate()
  }

  if (request.isSuccess) {
    return (
      <section className="card [--c:5]" role="status">
        <h2>Pedido enviado</h2>
        <p className="mb-[18px] mt-3">A resposta chega no WhatsApp {whatsapp}.</p>
        <Link to="/app/suporte" className={buttonClass('quiet')}>
          Acompanhar
        </Link>
      </section>
    )
  }

  return (
    <section className="card [--c:5]">
      <h2>{renewing ? `Renovar o ${name}` : `Assinar o ${name}`}</h2>
      <p className="mb-[18px] mt-3">
        {wanted === 'pro'
          ? 'Deixe seu WhatsApp. Vamos mandar a chave Pix para você pagar, e o plano é liberado assim que o pagamento cair.'
          : 'Deixe seu WhatsApp. Vamos chamar você para combinar o valor e a forma de pagamento.'}
      </p>
      <form className="grid gap-[18px]" onSubmit={submit} noValidate>
        <Segmented
          label="Plano"
          options={[
            { id: 'pro', label: 'Pro' },
            { id: 'enterprise', label: 'Enterprise' },
          ]}
          value={wanted}
          onChange={setWanted}
        />
        <Input
          label="WhatsApp para resposta"
          type="tel"
          autoComplete="tel"
          placeholder="(11) 99999-9999"
          value={whatsapp}
          error={phoneError}
          onChange={(e) => {
            setWhatsapp(e.target.value)
            setPhoneError(null)
          }}
        />
        {request.isError ? (
          <p className="field-error mt-0" role="alert">
            {errorMessage(request.error, 'Não deu para enviar. Tente de novo.')}
          </p>
        ) : null}
        <Button type="submit" size="xl" loading={request.isPending}>
          Enviar pedido
        </Button>
      </form>
    </section>
  )
}
