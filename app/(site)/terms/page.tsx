import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/site/LegalPage'

export const metadata: Metadata = { title: 'Terms' }

const CONTACT = 'info@rickbrown.co.uk'

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="5 December 2026">
      <p>By signing in to Kanso, you agree to these terms.</p>

      <h2>Using Kanso</h2>
      <p>
        Kanso is free to use. Use it for your own planning, and don’t use it to store anything
        unlawful or to disrupt the service for others.
      </p>

      <h2>Your content</h2>
      <p>
        What you put on your boards is yours. Kanso stores it only so it can show it back to you, as
        described in the <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>No guarantees</h2>
      <p>
        Kanso is provided as it is, without any warranty. It is run independently, and it may
        change, have downtime, or be shut down. Use the Backup menu to export your boards
        regularly if they matter to you. If Kanso is ever going to close, accounts will be given
        notice so boards can be exported first.
      </p>

      <h2>Closing your account</h2>
      <p>
        You can stop using Kanso at any time. To delete your account and everything in it, email{' '}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Accounts used to break these terms may be
        removed.
      </p>

      <h2>Changes</h2>
      <p>If these terms change, the date at the top will change with them.</p>
    </LegalPage>
  )
}
