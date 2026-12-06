import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/site/LegalPage'

export const metadata: Metadata = { title: 'Privacy' }

const CONTACT = 'info@rickbrown.co.uk'

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="6 December 2026">
      <p>
        Kanso is a small, independently run app. This page explains what it stores about you, why,
        and how to have it removed.
      </p>

      <h2>What Kanso stores</h2>
      <ul>
        <li>
          <strong>Your account.</strong> When you sign in with GitHub or Google, Kanso receives your
          email address, your name and your profile picture from that service. They are used to
          identify your account and are not shared with anyone.
        </li>
        <li>
          <strong>Your boards.</strong> Everything you add: boards, columns and cards, including
          descriptions, due dates, priorities, labels and checklists.
        </li>
        <li>
          <strong>Each card’s history.</strong> When a card was moved between columns, edited,
          archived or restored, so you can see it on the card. It records the names of the
          columns a card moved between, which fields an edit changed and the name of a checklist
          item you ticked or unticked. It does not keep what a field said before you changed it.
        </li>
        <li>
          <strong>Your theme.</strong> Whether you chose light or dark mode is kept in your
          browser’s local storage, on your device only.
        </li>
      </ul>
      <p>
        Kanso uses cookies only to keep you signed in. There are no ads, no analytics and no
        tracking of any kind.
      </p>

      <h2>Who can see your boards</h2>
      <p>
        Only you. The database enforces this with row-level security: it only ever returns the
        rows that belong to the signed-in account.
      </p>

      <h2>Where it is kept</h2>
      <p>Kanso relies on these services to run:</p>
      <ul>
        <li><strong>Supabase</strong> stores your account and boards in a Postgres database.</li>
        <li><strong>Vercel</strong> hosts the app, and keeps standard server logs.</li>
        <li><strong>GitHub</strong> or <strong>Google</strong> confirms who you are when you sign in.</li>
      </ul>

      <h2>Getting your data, or deleting it</h2>
      <p>
        You can export any board, or all of them, as a JSON file from the Backup menu in the app,
        and delete any board yourself at any time. The export does not include card history.
        Deleting a card, column or board deletes its history too.
      </p>
      <p>
        To delete your whole account, email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> from the
        address you sign in with. Deleting an account deletes every board, column and card in it, and their history.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes, the date at the top will change with it. See also the{' '}
        <Link href="/terms">terms of use</Link>.
      </p>
    </LegalPage>
  )
}
