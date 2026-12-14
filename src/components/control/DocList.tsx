'use client'

import { useState, useTransition } from 'react'
import { ExternalLink, Lock, Pencil, Plus } from 'lucide-react'
import { deleteDocument, saveDocument, type DocForm } from '@/actions/control'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { DEPARTMENTS, type Choices, type Department, type DocView } from '@/lib/control/types'

export function DocList({ docs, choices, eventId = null, seesJudging, empty }: {
  docs: DocView[]
  choices: Choices
  eventId?: string | null
  seesJudging: boolean
  empty: string
}) {
  const [form, setForm] = useState<DocForm | null>(null)
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()

  const run = (step: () => Promise<{ error?: string }>) => {
    setError('')
    startTransition(async () => {
      const { error: message } = await step()
      if (message) setError(message)
      else setForm(null)
    })
  }
  const open = (next: DocForm) => { setError(''); setForm(next) }
  const departments = form && !choices.departments.includes(form.department as Department) ? [form.department as Department, ...choices.departments] : choices.departments

  return (
    <div>
      {docs.length === 0 ? <p className="py-4 text-nova-text-dim">{empty}</p> : (
        <ul className="divide-y divide-nova-ink/10">
          {docs.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-[200px] flex-1">
                <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-nova-primary hover:underline">
                  {doc.title}<ExternalLink size={14} aria-hidden="true" />
                </a>
                <p className="mt-0.5 text-sm text-nova-text-dim">{[!eventId && doc.event, DEPARTMENTS[doc.department], doc.owner ?? 'Nobody owns this yet'].filter(Boolean).join(' · ')}</p>
                {doc.judging_only && <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-nova-warning"><Lock size={13} aria-hidden="true" /> Only people who can see judging see this</p>}
              </div>
              <span className={doc.status === 'ready' ? 'badge-approved' : 'badge-pending'}>{doc.status === 'ready' ? 'Ready' : 'Draft'}</span>
              {doc.canManage && <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} aria-label={`Edit ${doc.title}`}
                onClick={() => open({ id: doc.id, version: doc.version, title: doc.title, url: doc.url, department: doc.department, event_id: doc.event_id ?? '', owner_id: doc.owner_id ?? '', status: doc.status, judging_only: doc.judging_only })} />}
            </li>
          ))}
        </ul>
      )}
      {choices.departments.length > 0 && (
        <Button variant="outline" size="sm" className="mt-3" icon={<Plus size={14} />}
          onClick={() => open({ title: '', url: '', department: choices.departments[0], event_id: eventId ?? '', owner_id: '', status: 'draft', judging_only: false })}>New document</Button>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit document' : 'New document'}>
        {form && (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => saveDocument(form)) }}>
            {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <Input label="Name" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus />
            <Input label="Google Drive link" type="url" placeholder="https://..." value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required
              hint="Who can open the file itself is set in Google Drive, not here." />
            <Select label="Team" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, judging_only: form.judging_only && e.target.value === 'judgement' })}
              options={departments.map((d) => ({ value: d, label: DEPARTMENTS[d] }))} />
            {form.department === 'judgement' && seesJudging && (
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={form.judging_only} onChange={(e) => setForm({ ...form, judging_only: e.target.checked })} className="h-5 w-5 accent-nova-primary" />
                Only for people who can see judging
              </label>
            )}
            <Select label="Who looks after it" value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
              options={[{ value: '', label: 'Nobody yet' }, ...choices.crew.map((c) => ({ value: c.id, label: c.name }))]} />
            {!eventId && <Select label="Event" value={form.event_id} onChange={(e) => setForm({ ...form, event_id: e.target.value })}
              options={[{ value: '', label: 'Not about one event' }, ...choices.events.map((e) => ({ value: e.id, label: e.title }))]} />}
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} options={[{ value: 'draft', label: 'Draft' }, { value: 'ready', label: 'Ready' }]} />
            <div className="flex gap-3">
              {form.id && <Button variant="danger" disabled={busy} onClick={() => { if (window.confirm(`Remove "${form.title}" from this list? It goes to the trash, and the file stays in Google Drive.`)) run(() => deleteDocument(form.id!, form.version!)) }}>Remove</Button>}
              <Button type="submit" fullWidth loading={busy}>Save</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
