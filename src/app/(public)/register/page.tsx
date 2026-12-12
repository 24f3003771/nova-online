'use client'

import { useState, useTransition, useEffect } from 'react'
import Link from 'next/link'
import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Mail, User, Phone, MapPin, ShieldCheck, ArrowLeft } from 'lucide-react'
import { FormNote, InsideBuilding } from '@/components/campus/InsideBuilding'
import { createClient } from '@/lib/neon/client'
import { fetchPincodeInfo } from './actions'

type UserType = 'iimb_student' | 'iimb_faculty'

const zoneOptions = [
  { value: '', label: 'Choose your zone' },
  { value: 'NORTH ZONE 01', label: 'NORTH ZONE 01' },
  { value: 'NORTH ZONE 02', label: 'NORTH ZONE 02' },
  { value: 'SOUTH ZONE 01', label: 'SOUTH ZONE 01' },
  { value: 'SOUTH ZONE 02', label: 'SOUTH ZONE 02' },
  { value: 'WEST ZONE 01', label: 'WEST ZONE 01' },
  { value: 'WEST ZONE 02', label: 'WEST ZONE 02' },
  { value: 'EAST ZONE', label: 'EAST ZONE' },
  { value: 'CENTRAL ZONE', label: 'CENTRAL ZONE' },
]

const batchOptions = [
  { value: '', label: 'Choose your batch' },
  { value: 'Batch 1', label: 'Batch 1' },
  { value: 'Batch 2', label: 'Batch 2' },
  { value: 'Batch 3', label: 'Batch 3' },
]

export default function RegisterPage() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [userType, setUserType] = useState<UserType>('iimb_student')
  const [pincodeLoading, setPincodeLoading] = useState(false)
  const [step, setStep] = useState<'form' | 'otp'>('form')
  const [otp, setOtp] = useState('')
  const [sentTo, setSentTo] = useState('')

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    pincode: '',
    state: '',
    city: '',
    batch: '',
    zone: '',
  })

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  // Pincode Auto-fetch
  useEffect(() => {
    if (form.pincode.length === 6 && userType === 'iimb_student') {
      const fetchLocation = async () => {
        setPincodeLoading(true)
        try {
          const data = await fetchPincodeInfo(form.pincode)
          if (data.success && data.city && data.state) {
            setForm(f => ({ ...f, city: data.city, state: data.state }))
            setError(null)
          } else {
            setError('Invalid Pincode')
          }
        } catch (err) {
          console.error('Pincode fetch failed', err)
        } finally {
          setPincodeLoading(false)
        }
      }
      fetchLocation()
    }
  }, [form.pincode, userType])

  const validate = () => {
    if (!form.fullName.trim()) return 'Full name is required'
    if (!form.email.includes('@')) return 'Enter a valid email address'
    if (!form.email.toLowerCase().endsWith('@iimb.ac.in')) return 'Email must end with @iimb.ac.in'
    if (form.password.length < 8) return 'Password must be at least 8 characters'
    if (form.password !== form.confirmPassword) return 'Passwords do not match'
    
    if (userType === 'iimb_student') {
      if (!form.phone.match(/^[6-9]\d{9}$/)) return 'Enter a valid 10-digit mobile number'
      if (!form.pincode.match(/^\d{6}$/)) return 'Enter a valid 6-digit pincode'
      if (!form.batch) return 'Select your batch'
      if (!form.zone) return 'Select your zone'
    }
    
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }
    setError(null)

    startTransition(async () => {
      const { data, error: failed } = await createClient().auth.signUp({ ...form, userType })
      if (failed) { setError(failed.message); return }
      setSentTo(data.sentTo)
      setStep('otp')
    })
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otp.trim()) {
      setError('Please enter the 6-digit code')
      return
    }
    setError(null)

    startTransition(async () => {
      const { error: failed } = await createClient().auth.verifySignUp(otp)
      if (failed) { setError(failed.message); return }
      // A full page load, so every page sees the new login straight away.
      window.location.href = '/dashboard'
    })
  }

  const student = userType === 'iimb_student'

  if (step === 'otp') {
    return (
      <InsideBuilding title="Check your mail" lead="Your invitation is inside. Type in the six digits and come on in.">
        {error && <FormNote>{error}</FormNote>}
        <p className="mb-5 leading-relaxed">
          We sent a 6-digit code to <strong className="break-all">{sentTo || 'your IIMB email'}</strong>. It can take a minute. If you do not see it, look in Junk.
        </p>
        <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
          <Input
            label="6-digit code"
            value={otp}
            onChange={e => setOtp(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            autoFocus
            className="py-4 text-center text-2xl font-bold tracking-[0.4em]"
          />
          <Button type="submit" size="lg" fullWidth loading={isPending}>Verify and go in</Button>
        </form>
        <button onClick={() => setStep('form')} className="mx-auto mt-4 flex min-h-[44px] items-center gap-2 font-semibold text-nova-primary hover:underline">
          <ArrowLeft size={16} aria-hidden="true" /> Wrong email? Go back
        </button>
      </InsideBuilding>
    )
  }

  return (
    <InsideBuilding wide title="You are inside" lead="This is the registration desk. Fill in the form, confirm your email and you can start picking events.">
      <div className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-nova-bg p-1" role="group" aria-label="I am registering as">
        {([['iimb_student', 'Student'], ['iimb_faculty', 'Faculty']] as const).map(([type, label]) => (
          <button
            key={type}
            type="button"
            aria-pressed={userType === type}
            onClick={() => setUserType(type)}
            className={`min-h-[44px] rounded-full font-bold transition-all ${userType === type ? 'bg-nova-primary text-white' : 'hover:text-nova-primary'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {error && <FormNote>{error}</FormNote>}
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Input label="Full name" autoComplete="name" icon={<User size={16} />} value={form.fullName} onChange={set('fullName')} required />
          <Input label="IIMB email" type="email" autoComplete="email" placeholder="you@iimb.ac.in" icon={<Mail size={16} />} value={form.email} onChange={set('email')} required />
          <Input label={student ? 'Mobile number' : 'Mobile number (optional)'} type="tel" autoComplete="tel-national" placeholder="10 digits" icon={<Phone size={16} />} value={form.phone} onChange={set('phone')} maxLength={10} required={student} />
          {student && (
            <>
              <Input label="Pincode" inputMode="numeric" placeholder="6 digits" hint={pincodeLoading ? 'Finding your city' : undefined} icon={<MapPin size={16} />} value={form.pincode} onChange={set('pincode')} maxLength={6} required />
              <Input label="City" value={form.city} onChange={set('city')} />
              <Input label="State" value={form.state} onChange={set('state')} />
              <Select label="Batch" options={batchOptions} value={form.batch} onChange={set('batch') as any} required />
              <Select label="Zone" options={zoneOptions} value={form.zone} onChange={set('zone') as any} required />
            </>
          )}
          <Input label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" icon={<ShieldCheck size={16} />} value={form.password} onChange={set('password')} required />
          <Input label="Confirm password" type="password" autoComplete="new-password" icon={<ShieldCheck size={16} />} value={form.confirmPassword} onChange={set('confirmPassword')} required />
        </div>
        <Button type="submit" size="xl" fullWidth loading={isPending} className="mt-7">Register now</Button>
      </form>
      <p className="mt-5 text-center">
        Already registered?{' '}
        <Link href="/login" className="font-bold text-nova-primary underline underline-offset-4">Login</Link>
      </p>
    </InsideBuilding>
  )
}
