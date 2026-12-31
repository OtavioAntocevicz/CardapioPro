import type { SupportNotificationStatus } from '@/types/database'

export const TICKET_STATUS: Record<SupportNotificationStatus, { label: string; className: string }> = {
  new: { label: 'Novo', className: 'tag-warm' },
  in_progress: { label: 'Em andamento', className: '' },
  done: { label: 'Finalizado', className: 'tag-ink' },
}
