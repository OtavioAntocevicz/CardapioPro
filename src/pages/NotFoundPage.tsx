import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { buttonClass } from '@/components/ui/buttonClass'
import { Home } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="tile-wall flex min-h-screen flex-col text-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5">
        <Logo onTile />
        <ThemeToggle />
      </header>
      <main className="mx-auto my-auto w-full max-w-5xl px-4 pb-24">
        <h1 className="max-w-[12ch] text-5xl font-extrabold leading-none tracking-tight sm:text-7xl">
          Página não encontrada
        </h1>
        <p className="mt-5 max-w-[44ch] text-lg text-brand-50">
          O endereço pode estar incorreto ou a página foi removida. Confira o link ou volte ao início.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className={buttonClass('accent')}>
            <Home className="h-4 w-4" aria-hidden />
            Ir para o início
          </Link>
          <Link to="/login" className={buttonClass('secondary')}>
            Entrar
          </Link>
        </div>
      </main>
    </div>
  )
}
