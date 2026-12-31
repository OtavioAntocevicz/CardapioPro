import { useToastStore } from '@/store/toastStore'
import { useEffect } from 'react'

export function Toaster() {
  const { toast, dismiss } = useToastStore()

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(dismiss, toast.undo ? 7000 : 4500)
    return () => window.clearTimeout(id)
  }, [toast, dismiss])

  return (
    <div role="status">
      {toast ? (
        <div className="toast" key={toast.id}>
          <span className={toast.undo ? '' : 'pr-3.5'}>{toast.text}</span>
          {toast.undo ? (
            <button
              type="button"
              className="btn btn-flame min-h-11 focus-visible:outline-white"
              onClick={() => {
                dismiss()
                toast.undo?.()
              }}
            >
              Desfazer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
