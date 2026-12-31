import { Logo } from '@/components/Logo'
import { PageLoading } from '@/components/ui/PageState'
import { Toaster } from '@/components/ui/Toaster'
import { useLogout } from '@/hooks/useLogout'
import { LogOut, type LucideIcon } from 'lucide-react'
import { Suspense, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

export type PanelNavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Outros endereços que pertencem ao mesmo item. */
  also?: string
  count?: number
}

type PanelShellProps = { items: PanelNavItem[]; admin?: boolean; children: ReactNode }

/** Menu e avisos comuns ao painel e à administração, que usa menu escuro para não ser confundida. */
export function PanelShell({ items, admin = false, children }: PanelShellProps) {
  const { pathname } = useLocation()
  const logout = useLogout()
  const root = items[0].to
  const isCurrent = ({ to, also }: PanelNavItem) =>
    pathname === to || pathname === also || (to !== root && pathname.startsWith(`${to}/`))

  return (
    <div className="wrap wrap-app">
      <header className={`topbar ${admin ? 'topbar-admin' : ''}`}>
        <Link to={root} className="rounded-full">
          <Logo />
          {admin ? <span className="sr-only">Administração</span> : null}
        </Link>
        <nav aria-label="Menu">
          {items.map((item) => (
            <Link key={item.to} to={item.to} aria-current={isCurrent(item) ? 'page' : undefined}>
              <item.icon size={21} aria-hidden />
              {item.label}
              {item.count ? <b className="tabular-nums">{item.count}</b> : null}
            </Link>
          ))}
        </nav>
        <button type="button" className="icon-btn bg-white" aria-label="Sair" onClick={() => void logout()}>
          <LogOut size={19} aria-hidden />
        </button>
      </header>
      <main>
        <Suspense fallback={<PageLoading />}>{children}</Suspense>
      </main>
      <Toaster />
    </div>
  )
}
