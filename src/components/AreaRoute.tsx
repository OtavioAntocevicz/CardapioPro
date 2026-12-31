import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { usePlatformAdmin } from '@/hooks/usePlatformAdmin'
import { Navigate, Outlet } from 'react-router-dom'

/** Separa a área do cliente (`/app`) da administração (`/admin`). Uma conta só entra em uma delas. */
export function AreaRoute({ area }: { area: 'client' | 'admin' }) {
  const { data: isAdmin, isError, refetch } = usePlatformAdmin()

  if (isError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
        <p>Não deu para carregar sua conta. Verifique sua internet.</p>
        <Button onClick={() => void refetch()}>Tentar de novo</Button>
      </div>
    )
  }
  if (isAdmin === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    )
  }
  if (isAdmin !== (area === 'admin')) return <Navigate to={isAdmin ? '/admin' : '/app'} replace />
  return <Outlet />
}
