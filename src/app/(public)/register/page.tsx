import { LoginClosed } from '@/components/campus/LoginClosed'
import { loginOpen } from '@/lib/loginGate'
import RegisterForm from './RegisterForm'

export const dynamic = 'force-dynamic'

export default async function RegisterPage() {
  return (await loginOpen()) ? <RegisterForm /> : <LoginClosed />
}
