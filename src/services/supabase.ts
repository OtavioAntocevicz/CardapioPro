import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/supabase'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

/**
 * Cliente com a sessão de quem entrou (singleton). O pacote é grande: páginas de visitante não
 * devem importar este arquivo. O cardápio público usa `publicMenu.ts`.
 */
export function getSupabase(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  return client
}
