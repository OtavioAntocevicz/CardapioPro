/** Marca do CardápioPro. Herda a cor do texto. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex min-h-11 items-center gap-[9px] text-xl font-extrabold tracking-[-0.03em] ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="14" cy="14" r="14" fill="#ff6a1f" />
        <circle cx="14" cy="14" r="6" fill="none" stroke="#181715" strokeWidth="3" />
      </svg>
      CardápioPro
    </span>
  )
}
