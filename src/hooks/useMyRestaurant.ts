import type { Restaurant } from '@/types/database'
import { useOutletContext } from 'react-router-dom'

/** Restaurante da conta. DashboardLayout só mostra as páginas do painel depois de carregá-lo. */
export function useMyRestaurant(): Restaurant {
  return useOutletContext<Restaurant>()
}
