type SegmentedProps<T extends string> = {
  label: string
  options: { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Botões lado a lado, um ligado por vez. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className = 'segmented',
}: SegmentedProps<T>) {
  return (
    <div className={className} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
