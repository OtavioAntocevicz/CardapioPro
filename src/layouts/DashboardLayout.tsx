import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { fetchIsPlatformAdmin } from '@/services/platformAdmin'
import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  CreditCard,
  LayoutDashboard,
  LayoutList,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Palette,
  Settings,
  Shield,
  Tags,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean }
type NavGroup = { title: string; items: NavItem[]; adminOnly?: boolean }

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Geral',
    items: [
      { to: '/app', label: 'Visão geral', icon: LayoutDashboard, end: true },
      { to: '/app/settings', label: 'Restaurante', icon: Settings },
    ],
  },
  {
    title: 'Cardápio',
    items: [
      { to: '/app/menus', label: 'Cardápios', icon: LayoutList },
      { to: '/app/categories', label: 'Categorias', icon: Tags },
      { to: '/app/products', label: 'Produtos', icon: Package },
      { to: '/app/personalizacao', label: 'Personalização', icon: Palette },
    ],
  },
  {
    title: 'Conta',
    items: [
      { to: '/app/plans', label: 'Planos', icon: CreditCard },
      { to: '/app/support', label: 'Suporte', icon: LifeBuoy },
    ],
  },
  {
    title: 'Administração',
    adminOnly: true,
    items: [
      { to: '/app/admin/plans', label: 'Planos (admin)', icon: Shield },
      { to: '/app/admin/notifications', label: 'Notificações', icon: Bell },
    ],
  },
]

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

function currentPageTitle(pathname: string): string {
  const match = ALL_ITEMS.filter((item) =>
    item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`),
  ).sort((a, b) => b.to.length - a.to.length)[0]
  return match?.label ?? 'Painel'
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-mustard-400 ${
    isActive
      ? 'bg-mustard-400 text-brand-950'
      : 'text-brand-50 hover:bg-white/10'
  }`

export function DashboardLayout() {
  const user = useAuthStore((s) => s.user)
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  const adminQuery = useQuery({
    queryKey: ['platform-admin', user?.id],
    queryFn: fetchIsPlatformAdmin,
    enabled: Boolean(user),
    staleTime: 60_000,
  })
  const isPlatformAdmin = Boolean(adminQuery.data)
  const pageTitle = currentPageTitle(pathname)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  async function handleLogout() {
    await getSupabase().auth.signOut()
    setSession(null)
    navigate('/login', { replace: true })
  }

  const email = user?.email ?? ''
  const initial = email.charAt(0).toUpperCase() || '?'

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-900 text-brand-100">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Logo onTile />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Navegação do painel">
        {NAV_GROUPS.filter((g) => !g.adminOnly || isPlatformAdmin).map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1.5 text-sm text-brand-300">
              {group.title}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={navClass}
                  onClick={() => setOpen(false)}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-white/15 p-3">
        <div className="flex items-center gap-3 px-1">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white"
            aria-hidden
          >
            {initial}
          </div>
          <p className="min-w-0 flex-1 truncate text-sm text-brand-100" title={email}>
            {email}
          </p>
        </div>
        <button
          type="button"
          className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold text-brand-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-mustard-400"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Sair
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 md:block">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal aria-label="Menu">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/60"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[min(280px,85vw)] shadow-2xl">
            {sidebar}
            <button
              type="button"
              className="absolute right-2 top-3 rounded-lg p-2.5 text-white hover:bg-white/10"
              onClick={() => setOpen(false)}
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/90 px-3 backdrop-blur md:px-8 dark:border-slate-800 dark:bg-slate-950/90">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
              {pageTitle}
            </span>
          </div>
          <ThemeToggle />
        </header>
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
