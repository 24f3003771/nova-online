'use client'

import { useState, useTransition, useEffect } from 'react'
import Link from 'next/link'
import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Mail, User, Phone, MapPin, ShieldCheck } from 'lucide-react'
import { FormNote, InsideBuilding } from '@/components/campus/InsideBuilding'
import { createClient } from '@/lib/neon/client'
import { fetchPincodeInfo } from './actions'
import { batchOptions, zoneName, zoneOptions } from '@/lib/zones'
import { MicrosoftButton } from '@/components/ui/MicrosoftButton'

type UserType = 'iimb_student' | 'iimb_faculty'
/** What the registrations already know about this person. Empty where they do not. */
type Listed = { zone: string; batch: string; phone: string }

export default function RegisterForm() {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [userType, setUserType] = useState<UserType>('iimb_student')
  const [pincodeLoading, setPincodeLoading] = useState(false)
  // Registering starts with the IIMB Microsoft account. Back from it, the person fills in the rest and sets a password.
  const [listed, setListed] = useState<Listed | null>(null)
  const [step, setStep] = useState<'start' | 'loading' | 'details'>('start')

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

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('microsoft')) return
    setStep('loading')
    createClient().auth.pendingProfile().then(({ data }: { data: { name: string; email: string; listed: Listed | null } | null }) => {
      if (!data) { history.replaceState(null, '', '/register'); setStep('start'); return }
      setStep('details')
      // The iimbx addresses are faculty and associates, so that is picked for them.
      if (!data.listed && data.email.endsWith('@iimbx.iimb.ac.in')) setUserType('iimb_faculty')
      setListed(data.listed)
      setForm(f => ({ ...f, ...data.listed, fullName: f.fullName || data.name, email: data.email }))
    })
  }, [])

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
    if (form.password.length < 8) return 'Password must be at least 8 characters'
    if (form.password !== form.confirmPassword) return 'Passwords do not match'
    
    if (userType === 'iimb_student') {
      if (!form.phone.match(/^[6-9]\d{9}$/)) return 'Enter a valid 10-digit mobile number'
      if (!listed && !form.pincode.match(/^\d{6}$/)) return 'Enter a valid 6-digit pincode'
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
      const { confirmPassword: _, email: __, ...details } = form
      const { error: failed } = await createClient().auth.finishProfile({ ...details, userType })
      if (failed) setError(failed.message)
      // A full page load, so every page sees the new login straight away.
      else window.location.href = '/dashboard'
    })
  }

  const microsoft = () => {
    setError(null)
    startTransition(async () => {
      const { error: failed } = await createClient().auth.microsoft()
      if (failed) setError(failed.message)
    })
  }

  const student = userType === 'iimb_student'

  if (step !== 'details') {
    return (
      <InsideBuilding title="You are inside" lead="This is the registration desk. Start with your IIMB Microsoft account, then set a password and fill in a few details.">
        {error && <FormNote>{error}</FormNote>}
        <MicrosoftButton loading={isPending || step === 'loading'} onClick={microsoft} />
        <p className="mt-5 text-center">
          Already registered?{' '}
          <Link href="/login" className="font-bold text-nova-primary underline underline-offset-4">Login</Link>
        </p>
      </InsideBuilding>
    )
  }

  return (
    <InsideBuilding wide title="Almost in" lead={listed ? 'Your details are from the list of your Zonal Representative. Set a password, so you can also log in with your email.' : 'Fill in the rest and set a password, so you can also log in with your email.'}>
      {!listed && <div className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-nova-bg p-1" role="group" aria-label="I am registering as">
        {([['iimb_student', 'Student'], ['iimb_faculty', 'Faculty / Associate']] as const).map(([type, label]) => (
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
      </div>}

      <form onSubmit={handleSubmit}>
        {error && <FormNote>{error}</FormNote>}
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Input label="Full name" autoComplete="name" icon={<User size={16} />} value={form.fullName} onChange={set('fullName')} required />
          <Input label="IIMB email" type="email" autoComplete="email" placeholder="you@iimb.ac.in" icon={<Mail size={16} />} value={form.email} className="bg-nova-bg" readOnly />
          <Input label={student ? 'Mobile number' : 'Mobile number (optional)'} type="tel" autoComplete="tel-national" placeholder="10 digits" icon={<Phone size={16} />} value={form.phone} onChange={set('phone')} maxLength={10} required={student} />
          {student && !listed && (
            <>
              <Input label="Pincode" inputMode="numeric" placeholder="6 digits" hint={pincodeLoading ? 'Finding your city' : undefined} icon={<MapPin size={16} />} value={form.pincode} onChange={set('pincode')} maxLength={6} required />
              <Input label="City" value={form.city} onChange={set('city')} />
              <Input label="State" value={form.state} onChange={set('state')} />
            </>
          )}
          {student && (listed?.batch
            ? <Input label="Batch" value={form.batch} className="bg-nova-bg" readOnly />
            : <Select label="Batch" options={batchOptions} value={form.batch} onChange={set('batch') as any} required />)}
          {student && (listed?.zone
            ? <Input label="Zone" value={zoneName(form.zone)} hint="Wrong zone or batch? Tell your Zonal Representative" className="bg-nova-bg" readOnly />
            : <Select label="Zone" options={zoneOptions} value={form.zone} onChange={set('zone') as any} required />)}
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
