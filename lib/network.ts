/**
 * True when the browser knows it has no network at all (Wi-Fi off, cable out).
 *
 * It can't spot a network with no internet behind it (e.g. a hotel login
 * page): the browser still reports "online" then. On the server, and in
 * environments without the flag, this returns false.
 */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false
}

/** Calls `onChange` whenever the browser goes offline or comes back. Returns a cleanup function. */
export function subscribeToNetwork(onChange: () => void): () => void {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

export const OFFLINE_SAVE_MESSAGE = "You're offline, so that change wasn't saved."
