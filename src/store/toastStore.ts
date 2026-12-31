import { create } from 'zustand'

type Toast = { id: number; text: string; undo?: () => void }

type ToastState = {
  toast: Toast | null
  show: (text: string, undo?: () => void) => void
  dismiss: () => void
}

let nextId = 0

/** Um aviso por vez: o mais novo substitui o anterior. */
export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (text, undo) => set({ toast: { id: ++nextId, text, undo } }),
  dismiss: () => set({ toast: null }),
}))

export const showToast = useToastStore.getState().show
