import { MissingSupabaseConfig } from '@/components/MissingSupabaseConfig'
import { useAuthBootstrap } from '@/hooks/useAuth'
import { QueryProvider } from '@/providers/QueryProvider'
import { isSupabaseConfigured } from '@/services/supabase'
import App from './App.tsx'

export function Root() {
  useAuthBootstrap()

  if (!isSupabaseConfigured) {
    return <MissingSupabaseConfig />
  }

  return (
    <QueryProvider>
      <App />
    </QueryProvider>
  )
}
