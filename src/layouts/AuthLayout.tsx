import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] dark:bg-slate-950">
      <div className="tile-wall flex flex-col justify-between px-5 py-5 lg:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-mustard-400">
            <Logo onTile />
          </Link>
          <div className="lg:hidden">
            <ThemeToggle />
          </div>
        </div>
        <p className="hidden font-display text-5xl font-extrabold leading-none tracking-tight text-white lg:block xl:text-6xl">
          Mudou o preço?
          <br />O cardápio já sabe.
        </p>
      </div>
      <div className="flex flex-1 flex-col px-5 py-10 lg:p-10">
        <div className="hidden self-end lg:block">
          <ThemeToggle />
        </div>
        <main className="mx-auto w-full max-w-sm lg:my-auto">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </main>
      </div>
    </div>
  )
}
