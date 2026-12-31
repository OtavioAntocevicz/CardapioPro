import { PageError, PageLoading } from '@/components/ui/PageState'
import { PanelShell, type PanelNavItem } from '@/layouts/PanelShell'
import { NewRestaurantPage } from '@/pages/dashboard/NewRestaurantPage'
import { fetchMyRestaurant } from '@/services/restaurants'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, LifeBuoy, Palette, Store, Utensils } from 'lucide-react'
import { Outlet } from 'react-router-dom'

const ITEMS: PanelNavItem[] = [
  { to: '/app', label: 'Cardápio', icon: Utensils, also: '/app/organizar' },
  { to: '/app/restaurante', label: 'Restaurante', icon: Store },
  { to: '/app/visual', label: 'Visual', icon: Palette },
  { to: '/app/plano', label: 'Plano', icon: CreditCard },
  { to: '/app/suporte', label: 'Suporte', icon: LifeBuoy },
]

export function DashboardLayout() {
  const { data, error, isPending, refetch } = useQuery({ queryKey: ['my-restaurant'], queryFn: fetchMyRestaurant })

  if (data === null) return <NewRestaurantPage />
  return (
    <PanelShell items={ITEMS}>
      {isPending ? (
        <PageLoading />
      ) : data ? (
        <Outlet context={data} />
      ) : (
        <PageError error={error} onRetry={() => void refetch()} />
      )}
    </PanelShell>
  )
}
