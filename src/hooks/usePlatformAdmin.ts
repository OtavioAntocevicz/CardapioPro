import { fetchIsPlatformAdmin } from '@/services/admin'
import { useAuthStore } from '@/store/authStore'
import { useQuery } from '@tanstack/react-query'

export function usePlatformAdmin() {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['platform-admin', userId],
    queryFn: fetchIsPlatformAdmin,
    enabled: Boolean(userId),
    staleTime: Infinity,
  })
}
