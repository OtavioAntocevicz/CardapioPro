import type { CSSProperties, ReactNode } from 'react'

/** Celular de 390 x 800 em escala, para mostrar o cardápio dentro de outra tela. */
export function Phone({ scale, label, children }: { scale: number; label: string; children: ReactNode }) {
  return (
    <div className="phone mx-auto" role="region" aria-label={label} style={{ '--z': scale } as CSSProperties}>
      <div>{children}</div>
    </div>
  )
}
