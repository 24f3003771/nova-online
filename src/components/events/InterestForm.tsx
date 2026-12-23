'use client'

import { useState, useTransition } from 'react'
import { Hand } from 'lucide-react'
import { expressInterest } from '@/actions/interest'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { checkInterest, type InterestErrors, type InterestForm as Form } from '@/lib/interest'
import { batchOptions, zoneOptions } from '@/lib/zones'

const EMPTY: Form = { name: '', email: '', phone: '', zone: '', batch: '' }
/** Kept while the page is open, so the next event is one click */
let last = EMPTY

export function InterestForm({ eventId, title, email }: { eventId: string; title: string; email?: string }) {
  const [open, setOpen] = useState(false)
  const [busy, start] = useTransition()
  const [form, setForm] = useState<Form>(EMPTY)
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<InterestErrors>({})
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const set = (key: keyof Form) => (e: { target: { value: string } }) => { setForm({ ...form, [key]: e.target.value }); setErrors({ ...errors, [key]: undefined }); setError('') }

  if (done) return (
    <p role="status" className="rounded-md bg-green-100 px-4 py-3 text-center text-green-900">
      <strong className="block">Thank you! Your interest in {title} is saved.</strong>
      This is not a registration yet. Your Zonal Representative chooses the final names.
    </p>
  )
  if (!open) return (
    <div className="flex justify-center"><Button size="lg" icon={<Hand size={18} />} onClick={() => { setForm({ ...last, email: last.email || email || '' }); setOpen(true) }}>Express your interest</Button></div>
  )

  return (
    <form noValidate className="flex flex-col gap-4 rounded-md bg-nova-bg p-4 sm:p-5" aria-label={`Express your interest in ${title}`} onSubmit={(e) => {
      e.preventDefault()
      setError('')
      const checked = checkInterest(form)
      if ('errors' in checked) { setErrors(checked.errors); return }
      start(async () => {
        const answer: Awaited<ReturnType<typeof expressInterest>> = await expressInterest(eventId, { ...form, website }).catch(() => ({ error: 'The internet connection broke. Try again' }))
        if (answer.done) { last = form; setDone(true) }
        else { setErrors(answer.errors ?? {}); setError(answer.error ?? '') }
      })
    }}>
      <div>
        <h3 className="font-display text-2xl">Express your interest</h3>
        <p className="text-sm text-nova-text-dim">We share this with your Zonal Representative, who chooses the final names. It is not a registration.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input id="interest-name" label="Full name" required autoComplete="name" maxLength={80} value={form.name} onChange={set('name')} error={errors.name} />
        <Input id="interest-email" label="IIMB email" required type="email" autoComplete="email" maxLength={120} placeholder="name@iimb.ac.in" value={form.email} onChange={set('email')} error={errors.email} />
        <Select id="interest-zone" label="Zone" required options={zoneOptions} value={form.zone} onChange={set('zone')} error={errors.zone} />
        <Select id="interest-batch" label="Batch" required options={batchOptions} value={form.batch} onChange={set('batch')} error={errors.batch} />
        <Input id="interest-phone" label="WhatsApp number (optional)" type="tel" autoComplete="tel" maxLength={25} placeholder="98xxxxxxxx" value={form.phone} onChange={set('phone')} error={errors.phone} />
      </div>
      <div className="hidden" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>
      {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-900">{error}</p>}
      <div className="flex flex-wrap gap-2"><Button type="submit" loading={busy}>Send</Button><Button type="button" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button></div>
    </form>
  )
}
