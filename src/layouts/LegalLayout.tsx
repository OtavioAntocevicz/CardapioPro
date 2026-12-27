import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { LEGAL } from '@/config/legal'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="tile-wall pb-10 text-white">
        <header className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-5">
          <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-mustard-400">
            <Logo onTile />
          </Link>
          <ThemeToggle />
        </header>
        <div className="mx-auto max-w-3xl px-4 pt-6">
          <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
          <p className="mt-3 text-brand-50">Atualizado em {LEGAL.updatedAt}</p>
        </div>
      </div>
      <main className="mx-auto max-w-3xl space-y-10 px-4 py-12">{children}</main>
      <footer className="mx-auto flex max-w-3xl gap-5 px-4 pb-12 text-sm">
        <Link to="/termos" className="underline underline-offset-4">
          Termos de uso
        </Link>
        <Link to="/privacidade" className="underline underline-offset-4">
          Política de privacidade
        </Link>
      </footer>
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      <div className="mt-3 max-w-[68ch] space-y-3 leading-relaxed text-slate-700 dark:text-slate-300 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  )
}

export function LegalContact() {
  const { companyName, document, contactEmail } = LEGAL
  return (
    <>
      {companyName ? (
        <p>
          Responsável: {companyName}
          {document ? `, ${document}` : ''}.
        </p>
      ) : null}
      <p>
        Fale com a gente em{' '}
        <Link to="/app/support" className="underline underline-offset-4">
          Suporte
        </Link>
        , dentro do painel
        {contactEmail ? (
          <>
            , ou por{' '}
            <a href={`mailto:${contactEmail}`} className="underline underline-offset-4">
              {contactEmail}
            </a>
          </>
        ) : null}
        .
      </p>
    </>
  )
}
