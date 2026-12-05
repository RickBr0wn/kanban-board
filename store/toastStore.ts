import { create } from 'zustand'

/** A button on a toast, e.g. "Undo". Clicking it also closes the toast. */
export type ToastAction = { label: string; onClick: () => void }

/** 'error' toasts have a red border; 'info' toasts are neutral. */
export type ToastKind = 'error' | 'info'

export type Toast = { id: string; message: string; kind: ToastKind; action?: ToastAction }

export type ToastOptions = { kind?: ToastKind; action?: ToastAction }

type ToastStore = {
  toasts: Toast[]
  showToast: (message: string, options?: ToastOptions) => string
  dismissToast: (id: string) => void
}

export const TOAST_DURATION_MS = 5000

export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],

  showToast: (message, { kind = 'error', action } = {}) => {
    const id = crypto.randomUUID()
    set((state) => ({ toasts: [...state.toasts, { id, message, kind, action }] }))
    setTimeout(() => get().dismissToast(id), TOAST_DURATION_MS)
    return id
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))

// Lets non-React code (like the board store) show and close toasts.
export const showToast = (message: string, options?: ToastOptions) =>
  useToastStore.getState().showToast(message, options)
export const dismissToast = (id: string) => useToastStore.getState().dismissToast(id)
