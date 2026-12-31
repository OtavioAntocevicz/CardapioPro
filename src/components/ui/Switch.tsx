type SwitchProps = {
  checked: boolean
  label: string
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function Switch({ checked, label, onChange, disabled }: SwitchProps) {
  return (
    <button
      type="button"
      className="switch"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <i />
    </button>
  )
}

/** Interruptor com título e explicação ao lado. */
export function SwitchRow({ title, hint, ...rest }: Omit<SwitchProps, 'label'> & { title: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <p>
        <strong className="block">{title}</strong>
        {hint ? <span className="text-muted">{hint}</span> : null}
      </p>
      <Switch label={title} {...rest} />
    </div>
  )
}
