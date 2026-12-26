'use client'

import { useState, useTransition, useEffect } from 'react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Mail, KeyRound, ShieldCheck } from 'lucide-react'
import { FormNote, InsideBuilding } from '@/components/campus/InsideBuilding'
import { createClient } from '@/lib/neon/client'
import { startSample } from '@/lib/neon/sampleData'
import { MicrosoftButton, OrPassword } from '@/components/ui/MicrosoftButton'

export default function LoginForm({ teamOnly = false }: { teamOnly?: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  
  // Forgot Password State
  const [isResetting, setIsResetting] = useState(false)
  const [resetStep, setResetStep] = useState<'email' | 'otp' | 'new-password'>('email')
  const [resetEmail, setResetEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')

  // The emailed code is offered only once Microsoft login has failed. This remembers a try that left the page, so someone who comes
  // back from a Microsoft page that never opened is offered it too.
  const [microsoftFailed, setMicrosoftFailed] = useState(false)
  useEffect(() => {
    const back = () => { if (sessionStorage.getItem('nova_microsoft') && !window.location.search.includes('verifier')) setMicrosoftFailed(true) }
    back()
    const shown = (e: PageTransitionEvent) => { if (e.persisted) back() }
    window.addEventListener('pageshow', shown)
    return () => window.removeEventListener('pageshow', shown)
  }, [])
  const microsoft = () => {
    setError(null)
    startTransition(async () => {
      const { error: failed } = await createClient().auth.microsoft()
      if (!failed) return sessionStorage.setItem('nova_microsoft', '1')
      setError(failed.message)
      if (failed.microsoftFailed) setMicrosoftFailed(true)
    })
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('error') === 'not_allowed') {
      setError('Your email is no longer on the allowed list. Please contact the team.')
      createClient().auth.signOut()
    }
    if (params.get('error') === 'microsoft') { setError('Microsoft login did not work'); setMicrosoftFailed(true) }
    // Back from Microsoft. A first login goes on to the details form on the register page.
    const verifier = params.get('neon_auth_session_verifier')
    if (verifier) {
      history.replaceState(null, '', '/login')
      startTransition(async () => {
        const { data, error: failed } = await createClient().auth.finishMicrosoft(verifier)
        if (!failed?.microsoftFailed) sessionStorage.removeItem('nova_microsoft')
        else setMicrosoftFailed(true)
        if (failed) setError(failed.message)
        else window.location.href = data?.profile ? '/register?microsoft=1' : '/login'
      })
    }
  }, [])

  /** Runs one step, shows what went wrong if anything did. */
  const attempt = (step: () => Promise<{ error: { message: string } | null }>, then: () => void) => {
    setError(null)
    startTransition(async () => {
      const { error: failed } = await step()
      if (failed) setError(failed.message)
      else then()
    })
  }

  // Back to this page: the middleware sends everyone on to the part of the site that is theirs.
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    attempt(() => createClient().auth.signIn(email, password), () => { window.location.href = '/login' })
  }

  // Localhost only: walks around on sample data, never in the real database.
  const demo = (role: 'super_admin' | 'student') => {
    startSample(role)
    window.location.href = role === 'student' ? '/dashboard' : '/admin'
  }

  const handleForgotPassword = () => {
    if (!resetEmail) { setError('Enter your IIMB email first'); return }
    attempt(() => createClient().auth.sendResetCode(resetEmail), () => setResetStep('otp'))
  }
  const handleVerifyOtp = () => attempt(() => createClient().auth.checkResetCode(otp), () => setResetStep('new-password'))
  const handleUpdatePassword = () => attempt(() => createClient().auth.resetPassword(otp, newPassword), () => {
    setIsResetting(false)
    setResetStep('email')
    setOtp('')
    setNewPassword('')
    setError('Password updated successfully. You can log in now.')
  })

  const note = error && <FormNote good={error.includes('successfully')}>{error}</FormNote>

  if (isResetting) {
    return (
      <InsideBuilding title="Forgot it? It happens" lead="Tell us your IIMB email. We will send a code there so you can set a new password.">
        {note}
        <div className="flex flex-col gap-5">
          {resetStep === 'email' && (
            <>
              <Input label="IIMB email" type="email" autoComplete="username" placeholder="you@iimb.ac.in" icon={<Mail size={16} />} value={resetEmail} onChange={e => setResetEmail(e.target.value)} required />
              <Button size="lg" fullWidth loading={isPending} onClick={handleForgotPassword}>Send code</Button>
            </>
          )}
          {resetStep === 'otp' && (
            <>
              <p className="leading-relaxed">We sent a code to <strong className="break-all">{resetEmail}</strong>. It can take a minute. If you do not see it, look in Junk.</p>
              <Input label="Code" inputMode="numeric" autoComplete="one-time-code" icon={<ShieldCheck size={16} />} value={otp} onChange={e => setOtp(e.target.value)} />
              <Button size="lg" fullWidth loading={isPending} onClick={handleVerifyOtp}>Verify code</Button>
            </>
          )}
          {resetStep === 'new-password' && (
            <>
              <Input label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" icon={<KeyRound size={16} />} value={newPassword} onChange={e => setNewPassword(e.target.value)} />
              <Button size="lg" fullWidth loading={isPending} onClick={handleUpdatePassword}>Update password</Button>
            </>
          )}
          <button onClick={() => setIsResetting(false)} className="min-h-[44px] font-semibold text-nova-primary hover:underline">Back to login</button>
        </div>
      </InsideBuilding>
    )
  }

  return (
    <InsideBuilding title={teamOnly ? 'Organisers only' : 'Welcome back'} lead={teamOnly ? 'Login is closed for students right now. The Nova team logs in here with the IIMB email and password.' : 'Your seat is where you left it. Nobody took it, we checked.'}>
      {note}
      {/* While login is closed there is no Microsoft button, so nothing goes to Microsoft */}
      {!teamOnly && <><MicrosoftButton loading={isPending} onClick={microsoft} />
      {microsoftFailed && (
        <div className="mt-4 rounded-md bg-nova-bg p-4 text-center">
          <p className="font-bold">Microsoft login not working?</p>
          <p className="mt-1 text-sm">First time here: register with a code (OTP) sent to your IIMB email. Already registered: use your password below.</p>
          <a href="/register?code=1" className="mt-1 inline-block py-2 font-bold text-nova-primary underline underline-offset-4">Register with a code</a>
        </div>
      )}
      <OrPassword /></>}
      <form onSubmit={handleLogin} className="flex flex-col gap-5">
        <Input label="IIMB email" type="email" autoComplete="username" placeholder="you@iimb.ac.in" icon={<Mail size={16} />} value={email} onChange={e => setEmail(e.target.value)} required />
        <div>
          <Input label="Password" type="password" autoComplete="current-password" icon={<KeyRound size={16} />} value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="button" onClick={() => setIsResetting(true)} className="mt-1 min-h-[40px] text-sm font-semibold text-nova-primary hover:underline">Forgot password?</button>
        </div>
        <Button type="submit" size="xl" fullWidth loading={isPending}>Login</Button>
      </form>
      {!teamOnly && <p className="mt-5 text-center text-sm text-nova-text-dim">Your Zonal Representative has signed you up. Log in with your IIMB email.</p>}

      {process.env.NODE_ENV === 'development' && <details className="mt-5 border-t border-nova-ink/10 pt-3 text-sm">
        <summary className="cursor-pointer py-2 font-semibold text-nova-muted">Demo logins</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button variant="outline" disabled={isPending} onClick={() => demo('super_admin')}>Admin</Button>
          <Button variant="outline" disabled={isPending} onClick={() => demo('student')}>Student</Button>
        </div>
      </details>}
    </InsideBuilding>
  )
}
