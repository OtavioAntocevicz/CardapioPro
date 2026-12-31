import type { AdminSpace } from '@/types/database'

/** Limites do plano grátis do Supabase: https://supabase.com/pricing */
const DATABASE_LIMIT_BYTES = 500_000_000
const FILES_LIMIT_BYTES = 1_000_000_000

/** A partir daqui o admin é avisado. */
export const WARN_AT_PERCENT = 70

export function spaceUsage(space: AdminSpace) {
  return [
    {
      label: 'Banco de dados',
      value: space.database_bytes,
      max: DATABASE_LIMIT_BYTES,
      warning: 'Se passar do limite, o Supabase pode restringir o projeto.',
    },
    {
      label: 'Fotos',
      value: space.files_bytes,
      max: FILES_LIMIT_BYTES,
      warning: 'Se passar do limite, as fotos podem parar de abrir nos cardápios.',
    },
  ].map((u) => ({ ...u, near: u.value >= (u.max * WARN_AT_PERCENT) / 100 }))
}
