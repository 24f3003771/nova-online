'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { removeJudge, saveJudge, setJudgesNeeded, type JudgeForm } from '@/actions/control'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { JUDGE_STATUS, type Judge, type JudgeStatus } from '@/lib/control/types'

const BADGE: Record<JudgeStatus, string> = { ask: 'badge-rejected', asked: 'badge-pending', confirmed: 'badge-approved', declined: 'badge-rejected' }

/** Judged in one round, where the average of the judges decides. The others follow once their rounds are settled. */
const marking = ['Hackathon']

/** Who judges what, how to reach them, and whether they have said yes. */
export function JudgeSheet({ judges, events }: { judges: Judge[]; events: { id: string; title: string; needed: number }[] }) {
  const [form, setForm] = useState<JudgeForm | null>(null)
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()

  const run = (step: () => Promise<{ error?: string }>) => {
    setError('')
    startTransition(async () => {
      const { error: message } = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) setError(message)
      else setForm(null)
    })
  }
  const open = (next: JudgeForm) => { setError(''); setForm(next) }
  const of = (id: string) => judges.filter((j) => j.event_id === id)
  const judged = events.filter((e) => e.needed > 0 || of(e.id).length > 0)
  const others = events.filter((e) => !judged.includes(e))

  return (
    <div>
      {error && !form && <p role="alert" className="mt-3 rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      <div className="divide-y divide-nova-ink/10">
        {judged.map((event) => (
          <section key={event.id} className="py-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h3 className="min-w-[200px] flex-1 text-lg font-bold">{event.title}</h3>
              <label className="flex items-center gap-2 text-sm">
                <span><strong>{of(event.id).filter((j) => j.status === 'confirmed').length}</strong> confirmed, needs</span>
                <select value={event.needed} disabled={busy} aria-label={`Judges needed for ${event.title}`} onChange={(e) => { const needed = Number(e.target.value); run(() => setJudgesNeeded(event.id, needed)) }} className="nova-input w-auto py-2">
                  {Array.from({ length: 21 }, (_, n) => <option key={n}>{n}</option>)}
                </select>
              </label>
              <Button size="sm" variant="outline" className="min-h-[44px]" icon={<Plus size={14} />} aria-label={`Add a judge for ${event.title}`}
                onClick={() => open({ event_id: event.id, full_name: '', about: '', email: '', phone: '', status: 'ask' })}>Add judge</Button>
              {marking.includes(event.title) && <Link href={`/admin/control/rubrics/${event.id}`} className="inline-flex min-h-[44px] items-center rounded-full bg-nova-primary px-4 text-sm font-bold text-white hover:bg-nova-primary-light">Links and marks</Link>}
            </div>
            {of(event.id).length === 0 ? <p className="mt-1 text-sm text-nova-text-dim">No judges added yet.</p> : (
              <ul className="mt-2 divide-y divide-nova-ink/10">
                {of(event.id).map((judge) => (
                  <li key={judge.id} className="flex items-center gap-3 py-2">
                    <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
                      <div className="min-w-0"><p className="break-words font-semibold">{judge.full_name}</p>{judge.about && <p className="break-words text-sm text-nova-text-dim">{judge.about}</p>}</div>
                      <div className="min-w-0 text-sm">
                        {judge.phone && <a href={`tel:${judge.phone.replace(/[^+\d]/g, '')}`} className="block py-0.5 text-nova-primary hover:underline">{judge.phone}</a>}
                        {judge.email && <a href={`mailto:${judge.email}`} className="block break-all py-0.5 text-nova-primary hover:underline">{judge.email}</a>}
                      </div>
                      <span className={`${BADGE[judge.status]} mt-1 justify-self-start sm:mt-0`}>{JUDGE_STATUS[judge.status]}</span>
                    </div>
                    <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} aria-label={`Edit ${judge.full_name}`}
                      onClick={() => open({ id: judge.id, version: judge.version, event_id: judge.event_id, full_name: judge.full_name, about: judge.about ?? '', email: judge.email ?? '', phone: judge.phone ?? '', status: judge.status })} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      {others.length > 0 && <p className="text-sm text-nova-text-dim">No outside judges needed: {others.map((e) => e.title).join(', ')}. If that changes, add a judge above and choose the event.</p>}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit judge' : 'Add a judge'}>
        {form && (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => saveJudge(form)) }}>
            {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <Input label="Name" value={form.full_name} maxLength={120} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required autoFocus />
            <Select label="Event" value={form.event_id} onChange={(e) => setForm({ ...form, event_id: e.target.value })} options={events.map((e) => ({ value: e.id, label: e.title }))} />
            <Input label="Company and role" value={form.about} maxLength={200} onChange={(e) => setForm({ ...form, about: e.target.value })} />
            <Input label="Phone" type="tel" value={form.phone} maxLength={30} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} maxLength={200} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={Object.entries(JUDGE_STATUS).map(([value, label]) => ({ value, label }))} />
            <div className="flex gap-3">
              {form.id && <Button type="button" variant="danger" disabled={busy} onClick={() => { if (window.confirm(`Remove ${form.full_name}? You can bring them back from the trash.`)) run(() => removeJudge(form.id!, form.version!)) }}>Remove</Button>}
              <Button type="submit" fullWidth loading={busy}>Save</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
