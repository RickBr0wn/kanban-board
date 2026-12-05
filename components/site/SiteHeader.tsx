import Link from 'next/link'
import { Enso } from '@/components/Enso'

export function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-6xl px-6 py-6 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-2.5 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kanso-indigo dark:focus-visible:outline-kanso-indigo-light">
        <Enso className="h-7 w-7" />
        <span className="font-display text-xl font-bold tracking-wide">Kanso</span>
      </Link>
      <Link
        href="/login"
        className="text-sm font-medium px-4 py-2 rounded-md border border-kanso-ink/20 hover:border-kanso-ink/50 dark:border-kanso-paper/25 dark:hover:border-kanso-paper/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kanso-indigo dark:focus-visible:outline-kanso-indigo-light"
      >
        Sign in
      </Link>
    </header>
  )
}
