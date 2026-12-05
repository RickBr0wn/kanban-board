import type { Metadata } from 'next'

// The sign-in page is a client component, which can't export metadata,
// so its title is set here.
export const metadata: Metadata = { title: 'Sign in' }

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
