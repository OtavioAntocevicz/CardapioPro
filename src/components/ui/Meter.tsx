type MeterProps = { label: string; value: number; max: number }

export function Meter({ label, value, max }: MeterProps) {
  return (
    <div
      className="meter"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      {value > 0 ? <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /> : null}
    </div>
  )
}
