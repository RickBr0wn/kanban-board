import { create } from 'zustand'

export type Toast = { id: string; message: string }

type ToastStore = {
  toasts: Toast[]
  showToast: (message: string) => void
  dismissToast: (id: string) => void
}

const TOAST_DURATION_MS = 5000

export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],

  showToast: (message) => {
    const id = crypto.randomUUID()
    set((state) => ({ toasts: [...state.toasts, { id, message }] }))
    setTimeout(() => get().dismissToast(id), TOAST_DURATION_MS)
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

// Lets non-React code (like the board store) show a toast.
export const showToast = (message: string) => useToastStore.getState().showToast(message)
