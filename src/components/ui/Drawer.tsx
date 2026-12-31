import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

type DrawerProps = {
  title: string
  /** Com alterações por salvar, um toque fora da gaveta não a fecha. */
  dirty?: boolean
  onClose: () => void
  children: ReactNode
}

/** Gaveta lateral sobre o painel. Usa `<dialog>` para prender o foco e fechar com Esc. */
export function Drawer({ title, dirty = false, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={(e) => {
        if (!dirty && e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <header className="flex shrink-0 items-center justify-between py-3.5 pl-[26px] pr-4 pt-[18px]">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-btn bg-paper" aria-label="Fechar" onClick={() => ref.current?.close()}>
          <X size={21} aria-hidden />
        </button>
      </header>
      {children}
    </dialog>
  )
}
