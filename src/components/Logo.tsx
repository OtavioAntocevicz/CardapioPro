/** Marca do CardápioPro. `onTile` = versão clara, para usar sobre o azulejo verde. */
export function Logo({ onTile = false, className = '' }: { onTile?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          onTile ? 'text-white' : 'text-slate-900 dark:text-white'
        }`}
      >
        CardápioPro
      </span>
    </span>
  )
}
