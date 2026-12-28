import { PanelLayout, type NavGroup } from '@/layouts/PanelLayout'
import {
  CreditCard,
  LayoutDashboard,
  LayoutList,
  LifeBuoy,
  Package,
  Palette,
  Settings,
  Tags,
} from 'lucide-react'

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
]

export function DashboardLayout() {
  return <PanelLayout groups={NAV_GROUPS} />
}
