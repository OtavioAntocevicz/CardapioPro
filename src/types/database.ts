import type { OpeningHours } from '@/utils/openingHours'

export type Plan = 'free' | 'pro' | 'enterprise'
export type SubscriptionStatus = 'active' | 'trialing' | 'paused' | 'canceled' | 'manual'

export interface Restaurant {
  id: string
  user_id: string
  name: string
  slug: string
  plan: Plan
  subscription_status: SubscriptionStatus
  current_period_end: string | null
  updated_by_admin_id: string | null
  updated_at: string
  created_at: string
  address: string | null
  phone: string | null
  whatsapp: string | null
  /** Ver `OpeningHours`; vindo do Supabase como jsonb. */
  opening_hours: unknown
  time_zone: string
  orders_enabled: boolean
  delivery_enabled: boolean
  /** Configuração do cardápio público; vindo do Supabase como jsonb. */
  theme?: unknown
}

/** O que o visitante do cardápio pode ler. */
export type PublicRestaurant = Pick<
  Restaurant,
  | 'id'
  | 'name'
  | 'slug'
  | 'theme'
  | 'address'
  | 'phone'
  | 'whatsapp'
  | 'opening_hours'
  | 'time_zone'
  | 'orders_enabled'
  | 'delivery_enabled'
>

export type RestaurantContact = Pick<
  Restaurant,
  'address' | 'phone' | 'whatsapp' | 'time_zone' | 'orders_enabled' | 'delivery_enabled'
> & { opening_hours: OpeningHours | null }

export interface Menu {
  id: string
  restaurant_id: string
  name: string
  slug: string
  is_active: boolean
  created_at: string
}

export interface Category {
  id: string
  restaurant_id: string
  menu_id: string
  name: string
  position: number
  created_at: string
}

export type ProductHighlightBadge = 'new' | 'bestseller' | 'special'

export interface Product {
  id: string
  restaurant_id: string
  menu_id: string
  category_id: string | null
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_available: boolean
  highlight_badge: ProductHighlightBadge | null
  position: number
  created_at: string
}

export type ProductInsert = Omit<Product, 'id' | 'created_at' | 'position'>
export type ProductUpdate = Partial<
  Pick<
    Product,
    'name' | 'description' | 'price' | 'image_url' | 'is_available' | 'category_id' | 'highlight_badge'
  >
>

export interface AdminRestaurant {
  id: string
  name: string
  slug: string
  owner_email: string
  owner_is_admin: boolean
  whatsapp: string | null
  plan: Plan
  effective_plan: Plan
  subscription_status: SubscriptionStatus
  current_period_end: string | null
  menus_count: number
  categories_count: number
  products_count: number
  created_at: string
  /** WhatsApp do cadastro do dono ou, em contas antigas, o do restaurante. */
  contact: string | null
  last_seen_at: string | null
  visits_today: number
  visits_30_days: number
}

export interface RestaurantNote {
  restaurant_id: string
  body: string
  updated_at: string
}

export interface AdminActivity {
  accounts: { id: string; whatsapp: string | null; last_seen_at: string | null }[]
  restaurants: { id: string; owner_id: string; visits_today: number; visits_30_days: number }[]
}

export interface AdminAccount {
  id: string
  email: string
  email_confirmed: boolean
  is_admin: boolean
  created_at: string
  last_sign_in_at: string | null
  /** WhatsApp informado no cadastro. Contas antigas não têm. */
  contact: string | null
  last_seen_at: string | null
  restaurants: {
    id: string
    name: string
    phone: string | null
    whatsapp: string | null
    address: string | null
  }[]
}

export interface AdminSpace {
  database_bytes: number
  files_bytes: number
  files_count: number
  /** Fotos que nenhum prato, logo ou capa usa mais. */
  unused_bytes: number
  unused_count: number
  tables: { name: string; bytes: number }[]
  /** Os 20 que mais ocupam. */
  restaurants: { id: string; name: string; bytes: number; files: number }[]
}

export interface AdminOverview {
  accounts: number
  accounts_without_restaurant: number
  open_tickets: number
  recent_errors: number
}

export interface ClientError {
  id: string
  message: string
  stack: string | null
  path: string | null
  browser: string | null
  occurrences: number
  first_seen_at: string
  last_seen_at: string
}

export interface AdminAuditLog {
  id: string
  admin_user_id: string
  restaurant_id: string
  action: string
  old_plan: Plan | null
  new_plan: Plan | null
  old_status: SubscriptionStatus | null
  new_status: SubscriptionStatus | null
  note: string | null
  new_period_end: string | null
  created_at: string
}

export type SupportRequestType = 'plan' | 'support'
export type SupportNotificationStatus = 'new' | 'in_progress' | 'done'

export interface SupportNotification {
  id: string
  restaurant_id: string
  user_id: string
  request_type: SupportRequestType
  contact_whatsapp: string
  message: string
  status: SupportNotificationStatus
  created_at: string
  handled_at: string | null
  handled_by_admin_id: string | null
  restaurant_name?: string
}
