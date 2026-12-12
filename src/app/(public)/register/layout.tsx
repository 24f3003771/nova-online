import { pageMeta } from '@/lib/site'

export const metadata = pageMeta('/register', 'Register for Nova Online 2026 | IIM Bangalore BBA DBE Fest',
  'Register for Nova Online 2026, the IIM Bangalore BBA DBE student fest. Use your IIMB email, confirm the code and pick your events.')

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children
}
