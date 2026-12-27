import { RESET_PASSWORD_PATH } from '@/config/routes'
import { getSupabase, isSupabaseConfigured } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { useEffect } from 'react'

export function useAuthBootstrap() {
  const setSession = useAuthStore((s) => s.setSession)
  const setInitialized = useAuthStore((s) => s.setInitialized)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSession(null)
      setInitialized(true)
      return
    }

    const supabase = getSupabase()
    let mounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return
      setSession(session)
      setInitialized(true)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      // Se o endereço não estiver liberado no Supabase, o link do email cai na página inicial.
      if (event === 'PASSWORD_RECOVERY' && window.location.pathname !== RESET_PASSWORD_PATH) {
        window.location.replace(RESET_PASSWORD_PATH)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [setSession, setInitialized])
}
