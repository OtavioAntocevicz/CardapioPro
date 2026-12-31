import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

type SheetProps = {
  title: string
  closeLabel?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

/**
 * Folha que sobe por cima do cardápio. É posicionada dentro dele, e não com `<dialog>`, para
 * também funcionar nas prévias. Quem abre deixa o resto do cardápio `inert`.
 */
export function Sheet({ title, closeLabel = 'Fechar', onClose, children, footer }: SheetProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  useEffect(() => {
    const opener = document.activeElement
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      // Espera o `inert` sair do elemento que abriu a folha.
      if (opener instanceof HTMLElement) requestAnimationFrame(() => opener.focus({ preventScroll: true }))
    }
  }, [])

  return (
    <div
      className="menu-veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        onClose()
      }}
    >
      <section className="menu-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="menu-sheet-head">
          <h2 id={titleId}>{title}</h2>
          <button ref={closeRef} type="button" className="menu-round" aria-label={closeLabel} onClick={onClose}>
            <X size={22} aria-hidden />
          </button>
        </header>
        <div className="menu-sheet-body">{children}</div>
        {footer ? <footer className="menu-sheet-foot">{footer}</footer> : null}
      </section>
    </div>
  )
}
