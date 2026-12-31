import { RESET_PASSWORD_PATH } from '@/config/routes'
import { useAuthStore } from '@/store/authStore'
import { useEffect } from 'react'

/** Acompanha a sessão. O Supabase é baixado à parte para não atrasar a primeira tela. */
export function useAuthBootstrap() {
  const setSession = useAuthStore((s) => s.setSession)
  const setInitialized = useAuthStore((s) => s.setInitialized)

  useEffect(() => {
    let mounted = true
    let unsubscribe = () => {}

    void import('@/services/supabase').then(async ({ getSupabase }) => {
      if (!mounted) return
      const { auth } = getSupabase()
      const { data } = auth.onAuthStateChange((event, session) => {
        setSession(session)
        // Se o endereço não estiver liberado no Supabase, o link do email cai na página inicial.
        if (event === 'PASSWORD_RECOVERY' && window.location.pathname !== RESET_PASSWORD_PATH) {
          window.location.replace(RESET_PASSWORD_PATH)
        }
      })
      unsubscribe = () => data.subscription.unsubscribe()

      const { data: current } = await auth.getSession()
      if (!mounted) return
      setSession(current.session)
      setInitialized(true)
    })

    return () => {
      mounted = false
      unsubscribe()
    }
  }, [setSession, setInitialized])
}
