'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/neon/client'
import { batchOptions, isZone, zoneName, zoneOptions } from '@/lib/zones'

interface ProfileClientProps {
  userData: any
}

export function ProfileClient({ userData }: ProfileClientProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [modalOpen, setModalOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [form, setForm] = useState({
    full_name: userData?.full_name || '',
    phone: userData?.phone || '',
    pincode: userData?.pincode || '',
    city: userData?.city || '',
    state: userData?.state || '',
    batch: userData?.batch || '',
    zone: isZone(userData?.zone) ? userData.zone as string : '',
  })

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }))

  const handleSave = () => {
    if (!form.full_name.trim()) { setError('Full Name is required'); return }
    setError(null)
    
    startTransition(async () => {
      const db = createClient()
      const { error: saveErr } = await db
        .from('users')
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim() || null,
          pincode: form.pincode.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          batch: form.batch.trim() || null,
          zone: form.zone.trim() || null,
        })
        .eq('id', userData.id)

      if (saveErr) {
        setError(`Failed to update profile: ${saveErr.message}`)
        return
      }

      setModalOpen(false)
      router.refresh()
    })
  }

  const fields = [
    ['Email', userData?.email],
    ['Phone', userData?.phone],
    ['Batch', userData?.batch],
    ['Zone', userData?.zone && zoneName(userData.zone)],
    ['City', [userData?.city, userData?.state].filter(Boolean).join(', ')],
    ['Pincode', userData?.pincode],
  ].filter(([, value]) => value)

  return (
    <>
        <section className="slab p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-3xl leading-tight sm:text-4xl">{userData?.full_name}</h2>
            </div>
            <Button variant="outline" className="shrink-0" icon={<Pencil size={15} />} onClick={() => setModalOpen(true)}>Edit</Button>
          </div>

          <dl className="mt-7 divide-y divide-nova-ink/10 border-t border-nova-ink/10">
            {fields.map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3.5 sm:grid-cols-[130px_1fr]">
                <dt className="text-nova-muted">{label}</dt>
                <dd className="break-words font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="md" title="Edit profile">
        <div className="flex flex-col gap-4">
          {error && <p role="alert" className="rounded-md bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">{error}</p>}
          <Input label="Full name" value={form.full_name} onChange={set('full_name')} required />
          <Input label="Phone" type="tel" value={form.phone} onChange={set('phone')} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="City" value={form.city} onChange={set('city')} />
            <Input label="State" value={form.state} onChange={set('state')} />
            <Input label="Pincode" inputMode="numeric" value={form.pincode} onChange={set('pincode')} />
            <Select label="Zone" value={form.zone} onChange={set('zone')} options={zoneOptions} />
          </div>
          <Select label="Batch" value={form.batch} onChange={set('batch')} options={form.batch && !batchOptions.some(b => b.value === form.batch) ? [...batchOptions, { value: form.batch, label: form.batch }] : batchOptions} />
          <div className="mt-2 flex gap-3">
            <Button variant="ghost" fullWidth onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button fullWidth loading={isPending} onClick={handleSave}>Save changes</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
