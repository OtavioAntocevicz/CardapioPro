import type {
  AdminAccount,
  AdminAuditLog,
  AdminOverview,
  AdminRestaurant,
  AdminSpace,
  ClientError,
  Plan,
  SubscriptionStatus,
} from '@/types/database'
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
  const { data, error } = await getSupabase().rpc('admin_list_restaurants')
  if (error) throw error
  return (data ?? []) as AdminRestaurant[]
}

export async function fetchAdminAccounts(): Promise<AdminAccount[]> {
  const { data, error } = await getSupabase().rpc('admin_list_accounts')
  if (error) throw error
  return (data ?? []) as AdminAccount[]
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
