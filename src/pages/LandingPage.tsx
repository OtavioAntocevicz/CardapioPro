import { MenuDemo } from '@/components/landing/MenuDemo'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { buttonClass } from '@/components/ui/buttonClass'
import { Link } from 'react-router-dom'

/** Recursos escritos como cardápio: item, pontilhado e o plano no lugar do preço. */
const FEATURES: { name: string; text: string; plan: 'Grátis' | 'Pro' }[] = [
  {
    name: 'Trocar um preço',
    text: 'Salvou no painel, mudou no celular do cliente. Nada de reimprimir.',
    plan: 'Grátis',
  },
  {
    name: 'Tirar o que acabou',
    text: 'Desmarque o prato e ele some do cardápio até você marcar de novo.',
    plan: 'Grátis',
  },
  {
    name: 'PDF para imprimir',
    text: 'Gere o arquivo com os itens disponíveis, com ou sem fotos.',
    plan: 'Grátis',
  },
  {
    name: 'Endereço e horário',
    text: 'O cliente vê se você está aberto agora e abre o mapa com um toque.',
    plan: 'Grátis',
  },
  {
    name: 'Pedido pelo WhatsApp',
    text: 'O cliente escolhe os pratos e o pedido chega escrito na sua conversa.',
    plan: 'Pro',
  },
  {
    name: 'QR Code das mesas',
    text: 'Baixe a imagem pronta, já apontando para o seu link.',
    plan: 'Pro',
  },
  {
    name: 'Suas cores, fontes e logo',
    text: 'Monte o visual no estúdio e acompanhe a prévia enquanto ajusta.',
    plan: 'Pro',
  },
  {
    name: 'Almoço e jantar separados',
    text: 'Até três cardápios por restaurante. Você escolhe qual fica no ar.',
    plan: 'Pro',
  },
]

const STEPS = [
  { title: 'Crie sua conta', text: 'Só email e senha. Não pedimos cartão.' },
  { title: 'Cadastre os pratos', text: 'Separe por categoria e coloque nome, preço e foto, se tiver.' },
  { title: 'Mande o link', text: 'Funciona no WhatsApp, na bio do Instagram ou onde o cliente estiver.' },
]

const onTileLink =
  'rounded-lg px-3 py-2.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-mustard-400'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="tile-wall">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-5">
          <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-mustard-400">
            <Logo onTile />
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Principal">
            <Link to="/planos" className={`${onTileLink} max-sm:hidden`}>
              Planos
            </Link>
            <Link to="/login" className={onTileLink}>
              Entrar
            </Link>
            <ThemeToggle />
          </nav>
        </header>

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:pb-20 lg:pt-10">
          <div>
            <h1 className="max-w-[13ch] text-5xl font-extrabold leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-7xl">
              O cardápio da casa no celular do cliente
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-brand-50 sm:text-xl">
              Cadastre pratos, preços e fotos. O cliente abre o link no navegador, sem baixar aplicativo e
              sem fazer login.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={buttonClass('accent', 'px-6 py-3.5 text-base')}>
                Criar cardápio grátis
              </Link>
              <Link
                to="/planos"
                className="inline-flex items-center justify-center rounded-lg bg-brand-900/80 px-6 py-3.5 text-base font-semibold text-white hover:bg-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard-400"
              >
                Ver planos
              </Link>
            </div>
          </div>
          <MenuDemo />
        </section>
      </div>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-20 lg:py-28" aria-labelledby="recursos">
          <h2 id="recursos" className="max-w-[18ch] text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            O que você pode pedir
          </h2>
          <ul className="mt-12 grid gap-x-16 gap-y-8 md:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.name}>
                <div className="flex items-baseline gap-3">
                  <h3 className="text-xl font-semibold">{f.name}</h3>
                  <span className="menu-leader" aria-hidden />
                  <span className="shrink-0 font-display text-lg font-bold text-brand-600 dark:text-mustard-400">
                    {f.plan}
                  </span>
                </div>
                <p className="mt-1 max-w-[48ch] text-base leading-relaxed text-slate-600 dark:text-slate-400">
                  {f.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="bg-slate-100 py-20 dark:bg-slate-900"
          aria-labelledby="como-funciona"
        >
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="como-funciona" className="text-4xl font-bold tracking-tight sm:text-5xl">
              Do cadastro à mesa
            </h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span
                    className="font-display text-6xl font-extrabold leading-none text-brand-600 dark:text-mustard-400"
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-3 text-2xl font-semibold">{s.title}</h3>
                  <p className="mt-1 max-w-[36ch] text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    {s.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="tile-wall py-14 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="max-w-[20ch] font-display text-3xl font-bold leading-tight sm:text-4xl">
              Seu primeiro cardápio é por nossa conta
            </p>
            <Link to="/register" className={buttonClass('accent', 'mt-6 px-6 py-3.5 text-base')}>
              Criar cardápio grátis
            </Link>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-brand-100">
            <Link to="/termos" className="underline-offset-4 hover:underline">
              Termos de uso
            </Link>
            <Link to="/privacidade" className="underline-offset-4 hover:underline">
              Privacidade
            </Link>
            <p>© {new Date().getFullYear()} CardápioPro</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
