import { PlanCards } from '@/components/plans/PlanCards'
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome'

export function PlansPublicPage() {
  return (
    <div className="wrap">
      <SiteHeader />
      <main>
        <div className="px-2 pb-8 pt-12">
          <h1 className="text-[clamp(44px,6vw,78px)]">Grátis para começar</h1>
          <p className="mt-4 max-w-[48ch] text-xl">
            O Free põe seu cardápio no ar. No Pro cabem mais pratos, com QR Code nas mesas e tudo com a sua cara.
          </p>
        </div>
        <PlanCards comparisonOpen />
      </main>
      <SiteFooter />
    </div>
  )
}
