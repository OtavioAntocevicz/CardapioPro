import { Logo } from '@/components/Logo'
import { buttonClass } from '@/components/ui/buttonClass'
import { PHOTO_CREDITS } from '@/data/demo'
import { Link } from 'react-router-dom'

const linkClass = 'inline-flex min-h-[46px] items-center px-3.5 font-semibold'

export function SiteHeader() {
  return (
    <header className="flex min-h-[76px] items-center justify-between px-2 sm:min-h-[88px]">
      <Link to="/" className="rounded-full">
        <Logo />
      </Link>
      <nav className="flex items-center gap-1" aria-label="Principal">
        <Link to="/planos" className={`${linkClass} max-sm:hidden`}>
          Planos
        </Link>
        <Link to="/login" className={linkClass}>
          Entrar
        </Link>
        <Link to="/register" className={buttonClass('primary', 'max-sm:px-4')}>
          Criar grátis
        </Link>
      </nav>
    </header>
  )
}

export function SiteFooter({ photoCredits = false }: { photoCredits?: boolean }) {
  return (
    <footer className="px-2 pb-2.5 pt-8">
      <div className="flex flex-wrap items-center gap-x-[22px]">
        <span className="mr-auto font-extrabold">CardápioPro</span>
        <Link to="/planos" className="inline-flex min-h-11 items-center">
          Planos
        </Link>
        <Link to="/termos" className="inline-flex min-h-11 items-center">
          Termos de uso
        </Link>
        <Link to="/privacidade" className="inline-flex min-h-11 items-center">
          Privacidade
        </Link>
      </div>
      {photoCredits ? (
        <details className="mt-2 text-muted">
          <summary className="flex min-h-11 w-fit items-center">Créditos das fotos</summary>
          <p className="max-w-[80ch] pb-2">
            Fotos com licença{' '}
            <a className="text-link" href="https://creativecommons.org/licenses/by/2.0/deed.pt-br">
              CC BY 2.0
            </a>
            , recortadas:{' '}
            {PHOTO_CREDITS.map(({ dish, author, url }, i) => (
              <span key={dish}>
                {i > 0 ? '; ' : ''}
                {dish}, <a className="underline underline-offset-2" href={url}>{author}</a>
              </span>
            ))}
            .
          </p>
        </details>
      ) : null}
    </footer>
  )
}
