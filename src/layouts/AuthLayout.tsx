import feijoada from '@/assets/dishes/feijoada-grande.webp'
import { Logo } from '@/components/Logo'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type AuthLayoutProps = { title: string; subtitle: string; children: ReactNode }

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="wrap flex min-h-dvh flex-col">
      <header className="flex min-h-[88px] items-center px-2">
        <Link to="/" className="rounded-full">
          <Logo />
        </Link>
      </header>
      <div className="grid flex-1 gap-3 lg:grid-cols-2">
        <main className="flex flex-col justify-center rounded-[28px] bg-white p-[clamp(24px,5vw,64px)] sm:rounded-[40px]">
          <h1>{title}</h1>
          <p className="mb-[26px] mt-2.5 text-muted">{subtitle}</p>
          {children}
        </main>
        <div className="relative hidden overflow-hidden rounded-[40px] text-white lg:block">
          <img src={feijoada} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-linear-to-b from-black/0 from-25% to-black/85" />
          <p className="absolute inset-x-10 bottom-10 text-[40px] font-extrabold leading-[1.06] tracking-[-0.03em]">
            Acabou a feijoada? Um toque e ela sai do cardápio.
          </p>
        </div>
      </div>
    </div>
  )
}
