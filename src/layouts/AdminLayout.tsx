import { PanelLayout, type NavGroup } from '@/layouts/PanelLayout'
import { Bug, LayoutDashboard, LifeBuoy, Store } from 'lucide-react'

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Administração',
    items: [
      { to: '/admin', label: 'Resumo', icon: LayoutDashboard, end: true },
      { to: '/admin/restaurantes', label: 'Restaurantes', icon: Store },
      { to: '/admin/chamados', label: 'Chamados', icon: LifeBuoy },
      { to: '/admin/erros', label: 'Erros do site', icon: Bug },
    ],
  },
]

export function AdminLayout() {
  return <PanelLayout groups={NAV_GROUPS} tone="admin" />
}
