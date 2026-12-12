import { pageMeta } from '@/lib/site'

export const metadata = pageMeta('/login', 'Log in | Nova Online 2026', 'Log in to Nova Online 2026 to see your events, teams and notices.')

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
