import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'

/** Shared frame for the privacy and terms pages: a readable column of prose. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-6 pt-10 pb-24">
        <article className="max-w-2xl prose prose-neutral dark:prose-invert prose-headings:font-display prose-headings:font-medium prose-a:text-kanso-indigo dark:prose-a:text-kanso-indigo-light prose-a:underline-offset-4">
          <h1>{title}</h1>
          <p className="text-sm">Last updated {updated}</p>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  )
}
