'use client'

import { useToastStore } from '@/store/toastStore'

export function Toaster() {
  const { toasts, dismissToast } = useToastStore()

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none"
    >
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg bg-white dark:bg-slate-800 border ${
            toast.kind === 'error'
              ? 'border-red-300 dark:border-red-900/60'
              : 'border-slate-200 dark:border-slate-700'
          }`}
        >
          <p className="flex-1 text-sm text-slate-800 dark:text-slate-100">
            {toast.message}
          </p>
          {toast.action && (
            <button
              onClick={() => {
                toast.action!.onClick()
                dismissToast(toast.id)
              }}
              className="px-2 py-1 text-sm font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-slate-700 rounded transition-colors"
            >
              {toast.action.label}
            </button>
          )}
          <button
            onClick={() => dismissToast(toast.id)}
            className="p-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded transition-colors"
            aria-label="Dismiss"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}
