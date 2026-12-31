import { Meter } from '@/components/ui/Meter'
import { spaceUsage } from '@/config/freeLimits'
import type { AdminSpace } from '@/types/database'
import { formatBytes } from '@/utils/format'

export function SpaceMeters({ space }: { space: AdminSpace }) {
  return (
    <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
      {spaceUsage(space).map((u) => (
        <div key={u.label}>
          <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
            <strong className="text-lg">{u.label}</strong>
            <span className="tabular-nums">
              <strong>{formatBytes(u.value)}</strong> de {formatBytes(u.max)}
            </span>
          </p>
          <Meter label={u.label} value={u.value} max={u.max} />
          <p className={`mt-2 ${u.near ? 'font-semibold text-danger' : 'text-muted'}`}>
            {u.near ? u.warning : `Livre: ${formatBytes(Math.max(0, u.max - u.value))}`}
          </p>
        </div>
      ))}
    </div>
  )
}
