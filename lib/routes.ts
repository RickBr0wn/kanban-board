// Which page each visitor may see. proxy.ts runs this before every request.

/** Pages anyone can open, signed in or not. */
const PUBLIC_PAGES = ['/', '/login', '/privacy', '/terms']

/** Folders whose pages are all public: the sign-in callback lives in /auth. */
const PUBLIC_FOLDERS = ['/auth']

function isPublic(pathname: string): boolean {
  return (
    PUBLIC_PAGES.includes(pathname) ||
    // "/auth" or "/auth/...", but not "/authors"
    PUBLIC_FOLDERS.some((folder) => pathname === folder || pathname.startsWith(`${folder}/`))
  )
}

/**
 * Where to send a request instead, or null to let it through.
 *
 * - Signed out: public pages open, anything else goes to sign in.
 * - Signed in: the home page and sign in go straight to the board, since
 *   there is nothing for a signed-in user to do on them.
 */
export function redirectFor(pathname: string, signedIn: boolean): string | null {
  if (signedIn) {
    return pathname === '/' || pathname === '/login' ? '/board' : null
  }
  return isPublic(pathname) ? null : '/login'
}
