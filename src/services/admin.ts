import { RESET_PASSWORD_PATH } from '@/config/routes'
import type {
  AdminAccount,
  AdminActivity,
  AdminAuditLog,
  AdminOverview,
  AdminRestaurant,
  AdminSpace,
  ClientError,
  Plan,
  RestaurantNote,
  SubscriptionStatus,
} from '@/types/database'
import { removeFiles } from './storage'
import { getSupabase } from './supabase'

export async function fetchIsPlatformAdmin(): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('is_platform_admin')
  if (error) throw error
  return data === true
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const { data, error } = await getSupabase().rpc('admin_overview')
  if (error) throw error
  return data as AdminOverview
}

export async function fetchAdminSpace(): Promise<AdminSpace> {
  const { data, error } = await getSupabase().rpc('admin_space')
  if (error) throw error
  return data as AdminSpace
}

export type SiteUsage = { limit: number; today: number; recentPeak: number }

/** Uso diário da Cloudflare. `null` onde o contador não existe (Vercel e desenvolvimento). */
export async function fetchSiteUsage(): Promise<SiteUsage | null> {
  const { data } = await getSupabase().auth.getSession()
  const res = await fetch('/api/usage', {
    headers: { authorization: `Bearer ${data.session?.access_token ?? ''}` },
  })
  if (!res.headers.get('content-type')?.includes('application/json')) return null
  const body = await res.json()
  if (!res.ok) throw new Error(body.error)
  return body as SiteUsage
}

export async function fetchAdminRestaurants(): Promise<AdminRestaurant[]> {
  const [{ data, error }, activity] = await Promise.all([
    getSupabase().rpc('admin_list_restaurants'),
    fetchAdminActivity(),
  ])
  if (error) throw error
  const accounts = new Map(activity.accounts.map((a) => [a.id, a]))
  const restaurants = new Map(activity.restaurants.map((r) => [r.id, r]))
  return ((data ?? []) as AdminRestaurant[]).map((r) => {
    const own = restaurants.get(r.id)
    const owner = own && accounts.get(own.owner_id)
    return {
      ...r,
      contact: owner?.whatsapp ?? r.whatsapp,
      last_seen_at: owner?.last_seen_at ?? null,
      visits_today: own?.visits_today ?? 0,
      visits_30_days: own?.visits_30_days ?? 0,
    }
  })
}

async function fetchAdminActivity(): Promise<AdminActivity> {
  const { data, error } = await getSupabase().rpc('admin_activity')
  if (error) throw error
  return data as AdminActivity
}

export async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  const [{ data, error }, activity] = await Promise.all([
    getSupabase().rpc('admin_list_accounts'),
    fetchAdminActivity(),
  ])
  if (error) throw error
  const accounts = new Map(activity.accounts.map((a) => [a.id, a]))
  return ((data ?? []) as AdminAccount[]).map((a) => ({
    ...a,
    contact: accounts.get(a.id)?.whatsapp ?? null,
    last_seen_at: accounts.get(a.id)?.last_seen_at ?? null,
  }))
}

const EMAIL_LIMIT = 'Muitos emails seguidos. Espere alguns minutos e tente de novo.'

export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}${RESET_PASSWORD_PATH}`,
  })
  if (error) throw error.status === 429 ? new Error(EMAIL_LIMIT) : error
}

export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await getSupabase().auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: `${window.location.origin}/app` },
  })
  if (error) throw error.status === 429 ? new Error(EMAIL_LIMIT) : error
}

/** Apaga a conta, os restaurantes e as fotos. Se as fotos falharem, elas aparecem em Espaço usado. */
export async function deleteAccount(id: string): Promise<void> {
  const { data, error } = await getSupabase().rpc('admin_delete_account', { p_user_id: id })
  if (error) throw error
  await removeFiles(data as string[]).catch((err) => console.warn('[CardápioPro] Fotos não removidas:', err))
}

/** Devolve quantos arquivos apagou. */
export async function deleteUnusedPhotos(): Promise<number> {
  const { data, error } = await getSupabase().rpc('admin_unused_files')
  if (error) throw error
  return removeFiles(data as string[])
}

export async function setRestaurantPlan(input: {
  restaurantId: string
  plan: Plan
  status: SubscriptionStatus
  periodEnd: string | null
  note: string
}): Promise<void> {
  const { error } = await getSupabase().rpc('admin_set_restaurant_plan_status', {
    p_restaurant_id: input.restaurantId,
    p_plan: input.plan,
    p_status: input.status,
    p_period_end: input.periodEnd,
    p_note: input.note,
  })
  if (error) throw error
}

const TRANSFER_ERRORS: Record<string, string> = {
  'account not found': 'Não há conta com este email. Peça para a pessoa se cadastrar primeiro.',
  'target is platform admin': 'Esta conta é de administrador. Escolha a conta de um cliente.',
  'target already has a restaurant': 'Esta conta já tem um restaurante.',
}

export async function transferRestaurant(restaurantId: string, email: string): Promise<void> {
  const { error } = await getSupabase().rpc('admin_transfer_restaurant', {
    p_restaurant_id: restaurantId,
    p_email: email,
  })
  if (error) throw new Error(TRANSFER_ERRORS[error.message] ?? error.message)
}

export async function fetchRestaurantNote(restaurantId: string): Promise<RestaurantNote | null> {
  const { data, error } = await getSupabase()
    .from('restaurant_notes')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .maybeSingle()
  if (error) throw error
  return data as RestaurantNote | null
}

export async function saveRestaurantNote(restaurantId: string, body: string): Promise<void> {
  const { error } = await getSupabase()
    .from('restaurant_notes')
    .upsert({ restaurant_id: restaurantId, body, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function fetchAuditLogs(restaurantId: string): Promise<AdminAuditLog[]> {
  const { data, error } = await getSupabase()
    .from('admin_audit_logs')
    .select('*')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .limit(20)
  if (error) throw error
  return (data ?? []) as AdminAuditLog[]
}

/** Últimas mudanças de plano, em todos os restaurantes. */
export async function fetchRecentPlanChanges(): Promise<AdminAuditLog[]> {
  const { data, error } = await getSupabase()
    .from('admin_audit_logs')
    .select('*')
    .neq('action', 'transfer')
    .order('created_at', { ascending: false })
    .limit(5)
  if (error) throw error
  return (data ?? []) as AdminAuditLog[]
}

export async function fetchClientErrors(): Promise<ClientError[]> {
  const { data, error } = await getSupabase()
    .from('client_errors')
    .select('*')
    .order('last_seen_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as ClientError[]
}

export async function deleteClientError(id: string): Promise<void> {
  const { error } = await getSupabase().from('client_errors').delete().eq('id', id)
  if (error) throw error
}
