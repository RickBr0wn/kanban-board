import Link from 'next/link'

const linkClass =
  'hover:text-kanso-ink dark:hover:text-kanso-paper underline-offset-4 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kanso-indigo dark:focus-visible:outline-kanso-indigo-light'

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-kanso-ink/10 dark:border-kanso-paper/10">
      <div className="mx-auto w-full max-w-6xl px-6 py-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-sm text-kanso-muted dark:text-kanso-paper/60">
        <p>
          <span className="font-display font-bold text-kanso-ink dark:text-kanso-paper">Kanso</span>
          <span className="ml-3">© 2026</span>
        </p>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/privacy" className={linkClass}>Privacy</Link>
          <Link href="/terms" className={linkClass}>Terms</Link>
          <a href="https://github.com/RickBr0wn/kanban-board" className={linkClass}>Source on GitHub</a>
        </nav>
      </div>
    </footer>
  )
}
