'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { isOffline, subscribeToNetwork } from '@/lib/network'
import { showToast } from '@/store/toastStore'

// The server can't know, so it assumes online. The browser corrects this on load.
const assumeOnline = () => false

/** A bar that stays at the top of the page for as long as the browser is offline. */
export function OfflineBar() {
  const offline = useSyncExternalStore(subscribeToNetwork, isOffline, assumeOnline)

  // A short note when the connection comes back, so the bar doesn't just vanish.
  useEffect(() => {
    const onOnline = () => showToast("You're back online.", { kind: 'info' })
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [])

  if (!offline) return null

  return (
    <div
      role="alert"
      className="sticky top-0 z-[60] px-4 py-2 text-center text-sm font-medium bg-amber-100 text-amber-900 border-b border-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800"
    >
      You&apos;re offline. Changes can&apos;t be saved until you reconnect.
    </div>
  )
}
