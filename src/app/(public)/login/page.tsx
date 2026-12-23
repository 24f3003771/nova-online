import { LoginClosed } from '@/components/campus/LoginClosed'
import { loginOpen } from '@/lib/loginGate'
import LoginForm from './LoginForm'

export const dynamic = 'force-dynamic'

export default async function LoginPage({ searchParams }: { searchParams: { team?: string } }) {
  if (await loginOpen()) return <LoginForm />
  // Closed: only the Nova team logs in, with a password, through /login?team=1
  return searchParams.team ? <LoginForm teamOnly /> : <LoginClosed />
}
