import { Logo } from '@/components/Logo'
import { buttonClass } from '@/components/ui/buttonClass'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="wrap flex min-h-dvh flex-col">
      <header className="flex min-h-[88px] items-center px-2">
        <Link to="/" className="rounded-full">
          <Logo />
        </Link>
      </header>
      <main className="card card-flame flex flex-1 flex-col justify-end gap-8 p-[clamp(24px,5vw,64px)] sm:rounded-[40px]">
        <div>
          <h1 className="max-w-[12ch] text-[clamp(48px,8vw,104px)] leading-[0.95]">Página não encontrada</h1>
          <p className="mt-5 max-w-[44ch] text-xl">O endereço pode estar errado ou a página saiu do ar.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/" className={buttonClass('primary', '', 'xl')}>
            Ir para o início
          </Link>
          <Link to="/login" className={buttonClass('light', '', 'xl')}>
            Entrar
          </Link>
        </div>
      </main>
    </div>
  )
}
