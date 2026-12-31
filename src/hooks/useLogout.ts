import { getSupabase } from '@/services/supabase'
import { useAuthStore } from '@/store/authStore'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

export function useLogout() {
  const qc = useQueryClient()
  const setSession = useAuthStore((s) => s.setSession)
  const navigate = useNavigate()
  return async () => {
    await getSupabase().auth.signOut()
    setSession(null)
    // A próxima conta neste aparelho não pode ver dados desta.
    qc.clear()
    navigate('/login', { replace: true })
  }
}
