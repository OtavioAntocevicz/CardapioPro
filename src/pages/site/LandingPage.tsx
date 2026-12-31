import picanha from '@/assets/dishes/picanha-grande.webp'
import { DishRow } from '@/components/dish/DishRow'
import { MenuView } from '@/components/menu/MenuView'
import { PlanCards } from '@/components/plans/PlanCards'
import { QrPattern } from '@/components/QrPattern'
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome'
import { buttonClass } from '@/components/ui/buttonClass'
import { Phone } from '@/components/ui/Phone'
import { DEMO_DISHES, DEMO_HOURS, DEMO_RESTAURANT, demoSections, type DemoDish } from '@/data/demo'
import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const EDITABLE = ['coxinha', 'croquete', 'torresmo']

export function LandingPage() {
  const [dishes, setDishes] = useState(DEMO_DISHES)
  const [draft, setDraft] = useState<{ id: string; price: number } | null>(null)
  const sections = useMemo(
    () => demoSections(dishes.map((d) => (d.id === draft?.id ? { ...d, price: draft.price } : d))),
    [dishes, draft],
  )
  const change = (id: string, patch: Partial<DemoDish>) =>
    setDishes((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  return (
    <div className="wrap">
      <SiteHeader />
      <main>
        <div className="bento [&>*]:sm:rounded-[40px]">
          <section className="card card-flame flex flex-col justify-between gap-[34px] [--c:8] sm:p-[clamp(28px,4.4vw,56px)]">
            <div>
              <h1 className="text-[clamp(46px,6.3vw,84px)] leading-[0.95] [word-spacing:0.06em]">
                <span className="block">Mude o preço aqui.</span> <span className="block">O cliente vê ali.</span>
              </h1>
              <p className="mt-5 max-w-[36ch] text-xl">
                Seu cardápio no celular do cliente, sempre certo. Sem aplicativo, sem cadastro e sem reimprimir.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/register" className={buttonClass('primary', '', 'xl')}>
                Criar cardápio grátis
              </Link>
              <Link to="/exemplo" className={buttonClass('light', '', 'xl')}>
                Ver um exemplo
              </Link>
            </div>
          </section>

          <section
            className="card card-ink flex flex-col items-center justify-center gap-[18px] [--c:4] lg:row-span-2"
            aria-label="Cardápio de exemplo"
          >
            <Phone scale={0.78} label="Prévia do cardápio">
              <MenuView
                restaurant={DEMO_RESTAURANT}
                hours={DEMO_HOURS}
                theme={DEFAULT_RESTAURANT_THEME}
                sections={sections}
                preview
              />
            </Phone>
            <p className="font-semibold">Cardápio de exemplo, ao vivo</p>
          </section>

          <section className="card [--c:8] sm:px-8" aria-labelledby="demo-title">
            <h2 id="demo-title" className="text-[27px]">
              Experimente agora
            </h2>
            <p className="mb-3.5 mt-1.5 text-muted">
              Troque um preço ou desligue um prato e veja o celular mudar.
            </p>
            {dishes
              .filter((d) => EDITABLE.includes(d.id))
              .map((d) => (
                <DishRow
                  key={d.id}
                  dish={d}
                  onPreviewPrice={(price) => setDraft(price === null ? null : { id: d.id, price })}
                  onPrice={(price) => change(d.id, { price })}
                  onAvailable={(is_available) => change(d.id, { is_available })}
                />
              ))}
          </section>

          <article className="card flex min-h-[260px] flex-col justify-between gap-5 [--c:4] sm:p-[30px]">
            <p className="flex flex-col gap-[3px] self-start rounded-[26px] rounded-bl-lg bg-paper px-5 py-4">
              <strong>Pedido para Boteco da Vila</strong>
              <span>1x Coxinha de frango</span>
              <span>2x Chope claro</span>
              <strong className="tabular-nums">Total R$ 52,90</strong>
            </p>
            <div>
              <h3 className="text-[26px]">O pedido chega escrito</h3>
              <p className="mt-2 text-muted">Na sua conversa do WhatsApp, com mesa, nome e pagamento.</p>
            </div>
          </article>
          <article className="card flex min-h-[330px] flex-col justify-end overflow-hidden text-white [--c:4] sm:p-[30px]">
            <img src={picanha} alt="Picanha na chapa" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-0 bg-linear-to-b from-black/0 from-25% to-black/85" />
            <div className="relative">
              <h3 className="text-[26px]">Foto que dá fome</h3>
              <p className="mt-2">Envie do celular. O tamanho se ajusta sozinho.</p>
            </div>
          </article>
          <article className="card flex min-h-[260px] flex-col justify-between gap-5 [--c:4] sm:p-[30px]">
            <QrPattern value={`${window.location.origin}/exemplo`} label="QR Code do cardápio de exemplo" className="w-[138px]" />
            <div>
              <h3 className="text-[26px]">QR Code para as mesas</h3>
              <p className="mt-2 text-muted">Imprima uma vez. Ele continua valendo quando o cardápio muda.</p>
            </div>
          </article>
        </div>

        <section aria-labelledby="plans-title">
          <h2 id="plans-title" className="px-2 pb-[30px] pt-[clamp(56px,8vw,88px)] text-[clamp(38px,5vw,62px)] tracking-[-0.05em]">
            Grátis para começar
          </h2>
          <PlanCards />
        </section>
      </main>
      <SiteFooter photoCredits />
    </div>
  )
}
