import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome'
import { LEGAL } from '@/config/legal'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="wrap">
      <SiteHeader />
      <main className="card px-[clamp(20px,5vw,64px)] py-[clamp(28px,5vw,64px)]">
        <h1 className="text-[clamp(38px,5vw,62px)]">{title}</h1>
        <p className="mt-3 text-muted">Atualizado em {LEGAL.updatedAt}</p>
        <div className="mt-12 space-y-10">{children}</div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[26px]">{title}</h2>
      <div className="mt-3 max-w-[68ch] space-y-3 text-[17px] leading-relaxed [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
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
        <Link to="/app/suporte" className="text-link">
          Suporte
        </Link>
        , dentro do painel
        {contactEmail ? (
          <>
            , ou por{' '}
            <a href={`mailto:${contactEmail}`} className="text-link">
              {contactEmail}
            </a>
          </>
        ) : null}
        .
      </p>
    </>
  )
}
