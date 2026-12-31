import { MenuView } from '@/components/menu/MenuView'
import { buttonClass } from '@/components/ui/buttonClass'
import { DEMO_DISHES, DEMO_HOURS, DEMO_RESTAURANT, demoSections } from '@/data/demo'
import { DEFAULT_RESTAURANT_THEME } from '@/types/theme'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

const sections = demoSections(DEMO_DISHES)

/** Cardápio de exemplo em tela cheia. O pedido mostra a mensagem, mas não abre o WhatsApp. */
export function ExamplePage() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 bg-ink px-4 py-1.5 text-white">
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 font-semibold focus-visible:outline-white">
          <ArrowLeft size={18} aria-hidden />
          Voltar
        </Link>
        <h1 className="text-[15px] font-medium tracking-normal max-sm:sr-only">Cardápio de exemplo</h1>
        <Link to="/register" className={buttonClass('flame', 'min-h-11 focus-visible:outline-white')}>
          Criar o meu
        </Link>
      </header>
      <main className="min-h-0 flex-1">
        <MenuView
          restaurant={DEMO_RESTAURANT}
          hours={DEMO_HOURS}
          theme={DEFAULT_RESTAURANT_THEME}
          sections={sections}
          preview
        />
      </main>
    </div>
  )
}
