import Image from 'next/image'
import Link from 'next/link'
import { Enso } from '@/components/Enso'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SiteFooter } from '@/components/site/SiteFooter'

// The public home page. Signed-in visitors never see it: proxy.ts sends
// them straight to /board.

// Only what the app really does. Keep this in step with the README.
const FEATURES = [
  {
    name: 'Drag and drop',
    text: 'Move cards between columns, reorder them, and rearrange the columns themselves.',
  },
  {
    name: 'Cards with detail',
    text: 'Markdown descriptions, due dates, priorities, colour labels and checklists you can tick straight from the board.',
  },
  {
    name: 'Find anything',
    text: 'Search card titles, descriptions and checklist items, then narrow down by label or priority.',
  },
  {
    name: 'Keyboard first',
    text: 'Add cards, columns and boards, and jump to search, without touching the mouse. Press ? to see every shortcut.',
  },
  {
    name: 'Archive, not delete',
    text: 'Clear finished cards off the board, one at a time or a whole done column, and bring them back whenever you like.',
  },
  {
    name: 'Column limits',
    text: 'Cap how many cards a column holds, so work in progress stays small enough to finish.',
  },
  {
    name: 'Saves as you go',
    text: 'Changes appear straight away and save in the background. If a save fails, the change is undone and you are told why.',
  },
  {
    name: 'Backups',
    text: 'Export one board or all of them as a JSON file, and import it again whenever you need to.',
  },
]

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <main>
        {/* Hero: the headline on the left, the ensō painting itself on the right. */}
        <section className="mx-auto w-full max-w-6xl px-6 pt-12 pb-20 md:pt-20 md:pb-28 grid gap-12 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div className="max-w-xl">
            <h1 className="font-display text-5xl md:text-6xl font-medium leading-[1.1] tracking-tight text-balance">
              Plan your work with nothing in the way.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-kanso-muted dark:text-kanso-paper/70">
              Kanso is a Kanban board for one person. Boards, columns and cards, with the details
              you need and none you don’t.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/login"
                className="px-6 py-3 rounded-md font-medium bg-kanso-indigo text-kanso-paper hover:bg-kanso-ink dark:bg-kanso-indigo-light dark:text-kanso-night dark:hover:bg-kanso-paper transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kanso-indigo dark:focus-visible:outline-kanso-indigo-light"
              >
                Sign in to start
              </Link>
              <p className="text-sm text-kanso-muted dark:text-kanso-paper/60">
                Free. Use your GitHub or Google account.
              </p>
            </div>
          </div>
          <Enso
            animate
            className="order-first md:order-none w-32 md:w-full max-w-sm md:justify-self-end text-kanso-ink dark:text-kanso-paper"
          />
        </section>

        {/* The real app, in whichever theme the visitor is using. */}
        <section className="mx-auto w-full max-w-6xl px-6">
          <figure className="rounded-lg overflow-hidden border border-kanso-ink/15 dark:border-kanso-paper/15 shadow-[0_30px_60px_-30px_rgb(21_26_45/0.45)]">
            <Image
              src="/screenshots/board-light.png"
              alt="A Kanso board for a website launch, with Backlog, To Do, In Progress, Review and Done columns of cards showing colour labels, priorities and due dates"
              width={3024}
              height={1320}
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="block dark:hidden"
            />
            <Image
              src="/screenshots/board-dark.png"
              alt="A Kanso board for a website launch, with Backlog, To Do, In Progress, Review and Done columns of cards showing colour labels, priorities and due dates"
              width={3024}
              height={1320}
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="hidden dark:block"
            />
          </figure>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto w-full max-w-6xl px-6 py-24 md:py-32 grid gap-10 md:grid-cols-[1fr_2fr]"
        >
          <h2 id="features-heading" className="font-display text-3xl md:text-4xl font-medium">
            What it does
          </h2>
          <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.name}>
                <dt className="font-semibold">{feature.name}</dt>
                <dd className="mt-1.5 leading-relaxed text-kanso-muted dark:text-kanso-paper/70">{feature.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="privacy-heading"
          className="border-t border-kanso-ink/10 dark:border-kanso-paper/10"
        >
          <div className="mx-auto w-full max-w-6xl px-6 py-24 md:py-32 grid gap-10 md:grid-cols-[1fr_2fr]">
            <h2 id="privacy-heading" className="font-display text-3xl md:text-4xl font-medium">
              Your boards stay yours
            </h2>
            <div className="max-w-2xl space-y-4 text-lg leading-relaxed text-kanso-muted dark:text-kanso-paper/70">
              <p>
                Your boards are stored in a Postgres database with row-level security, so the
                database itself only ever returns your own rows to you. Nobody else can see them.
              </p>
              <p>
                There are no ads and no tracking. You can export everything at any time.{' '}
                <Link
                  href="/privacy"
                  className="text-kanso-indigo dark:text-kanso-indigo-light underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kanso-indigo dark:focus-visible:outline-kanso-indigo-light"
                >
                  Read the privacy policy
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  )
}
