import { Shippori_Mincho } from 'next/font/google'

// The public pages (home, sign in, privacy, terms) share this layout.
// The brackets in the folder name "(site)" make it a route group: it groups
// pages under one layout without adding "/site" to their addresses.

// A Japanese Mincho serif, used for the wordmark and headlines only.
const shipporiMincho = Shippori_Mincho({
  weight: ['500', '700'],
  subsets: ['latin'],
  variable: '--font-shippori-mincho',
})

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${shipporiMincho.variable} flex-1 flex flex-col bg-kanso-paper text-kanso-ink dark:bg-kanso-night dark:text-kanso-paper`}
    >
      {children}
    </div>
  )
}
