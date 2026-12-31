import { PanelShell } from '@/layouts/PanelShell'
import { fetchAdminOverview } from '@/services/admin'
import { useQuery } from '@tanstack/react-query'
import { ChartNoAxesColumn, LifeBuoy, Store, TriangleAlert } from 'lucide-react'
import { Outlet } from 'react-router-dom'

export function AdminLayout() {
  const { data } = useQuery({ queryKey: ['admin-overview'], queryFn: fetchAdminOverview })
  return (
    <PanelShell
      admin
      items={[
        { to: '/admin', label: 'Resumo', icon: ChartNoAxesColumn },
        { to: '/admin/restaurantes', label: 'Restaurantes', icon: Store },
        { to: '/admin/chamados', label: 'Chamados', icon: LifeBuoy, count: data?.open_tickets },
        { to: '/admin/erros', label: 'Erros', icon: TriangleAlert, count: data?.recent_errors },
      ]}
    >
      <Outlet />
    </PanelShell>
  )
}
