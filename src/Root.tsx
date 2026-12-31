import { MissingSupabaseConfig } from '@/components/MissingSupabaseConfig'
import { QueryProvider } from '@/providers/QueryProvider'
import { isSupabaseConfigured } from '@/config/supabase'
import App from './App.tsx'

export function Root() {
  if (!isSupabaseConfigured) {
    return <MissingSupabaseConfig />
  }

  return (
    <QueryProvider>
      <App />
    </QueryProvider>
  )
}
