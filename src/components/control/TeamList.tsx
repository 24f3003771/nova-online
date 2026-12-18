'use client'

import { useState, useTransition } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { removeCrew, saveCrew, type CrewForm } from '@/actions/control'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { DEPARTMENTS, LEVELS, LEVEL_HELP, POSTS, usualLevel, type Crew, type Department, type Level, type Post } from '@/lib/control/types'
import { batchOptions } from '@/lib/zones'

/** `email` and `login` are only filled in for people this visitor may edit. */
export type CrewView = Crew & { canManage: boolean; open: number; heads: string[]; login: string | null }

export function TeamList({ crew, departments, posts, levels, mayGiveJudging }: {
  crew: CrewView[]; departments: Department[]; posts: Post[]; levels: Level[]; mayGiveJudging: boolean
}) {
  const [form, setForm] = useState<CrewForm | null>(null)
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
  const open = (next: CrewForm) => { setError(''); setForm(next) }

  return (
    <div>
      {departments.length > 0 && (
        <Button className="mb-6" icon={<Plus size={16} />} onClick={() => open({ full_name: '', email: '', batch: '', department: departments[0], post: 'member', access: 'view', judging: false })}>Add someone</Button>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        {(Object.keys(DEPARTMENTS) as Department[]).map((department) => {
          const people = crew.filter((c) => c.department === department)
            .sort((a, b) => Object.keys(POSTS).indexOf(a.post) - Object.keys(POSTS).indexOf(b.post))
          return (
            <section key={department} className="slab p-5 sm:p-6">
              <h2 className="font-display text-2xl">{DEPARTMENTS[department]}</h2>
              {people.length === 0 ? <p className="py-3 text-nova-text-dim">Nobody here yet</p> : (
                <ul className="divide-y divide-nova-ink/10">
                  {people.map((person) => (
                    <li key={person.id} className="flex items-center gap-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{person.full_name}</p>
                        {person.note && <p className="text-sm font-medium">{person.note}</p>}
                        <p className="text-sm text-nova-text-dim">{[POSTS[person.post], person.batch, `Can ${LEVELS[person.access].toLowerCase()}${person.judging ? ' and sees judging' : ''}`, person.open > 0 && `${person.open} open ${person.open === 1 ? 'task' : 'tasks'}`].filter(Boolean).join(' · ')}</p>
                        {person.heads.length > 0 && <p className="text-sm text-nova-text-dim">Heads {person.heads.join(' and ')}</p>}
                        {person.login && <p className="text-sm text-nova-warning">{person.login}</p>}
                      </div>
                      {person.canManage && <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} aria-label={`Edit ${person.full_name}`}
                        onClick={() => open({ id: person.id, version: person.version, full_name: person.full_name, email: person.email ?? '', batch: person.batch ?? '', department: person.department, post: person.post, access: person.access, judging: person.judging, note: person.note ?? '' })}>Edit</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit person' : 'Add someone'}>
        {form && (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => saveCrew(form)) }}>
            {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <Input label="Name" value={form.full_name} maxLength={120} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required autoFocus />
            <Input label="IIMB email" type="email" placeholder="name@iimb.ac.in" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              hint="The control room opens for them when they log in with this email." />
            <Select label="Batch" value={form.batch} onChange={(e) => setForm({ ...form, batch: e.target.value })} options={batchOptions} />
            <Input label="Note" value={form.note ?? ''} maxLength={120} onChange={(e) => setForm({ ...form, note: e.target.value })} hint="Optional. A short line under their name, such as UI and design." />
            <Select label="Team" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value, judging: form.judging && e.target.value !== 'prize' })} options={departments.map((d) => ({ value: d, label: DEPARTMENTS[d] }))} />
            <Select label="Role" value={form.post} onChange={(e) => { const post = e.target.value as Post; const usual = usualLevel(post); setForm({ ...form, post, access: levels.includes(usual) && !(usual === 'manage' && form.department === 'prize') ? usual : form.access }) }} options={posts.map((p) => ({ value: p, label: POSTS[p] }))} />
            <div>
              <Select label="Permission" value={form.access} onChange={(e) => setForm({ ...form, access: e.target.value })} options={levels.map((l) => ({ value: l, label: LEVELS[l] }))} />
              <p className="mt-1.5 text-sm text-nova-text-dim">{LEVEL_HELP[form.access as Level]}</p>
            </div>
            {form.department === 'prize' ? <p className="text-sm text-nova-text-dim">The Prize Wing can never see judging.</p> : (mayGiveJudging || form.judging) && (
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={form.judging} onChange={(e) => setForm({ ...form, judging: e.target.checked })} className="h-5 w-5 accent-nova-primary" />
                Can see judging: scores and entry codes
              </label>
            )}
            <div className="flex gap-3">
              {form.id && <Button variant="danger" disabled={busy} onClick={() => { if (window.confirm(`Take ${form.full_name} off the team? Their tasks stay, with nobody on them. You can bring the person back from the trash, but not who had which task.`)) run(() => removeCrew(form.id!, form.version!)) }}>Remove</Button>}
              <Button type="submit" fullWidth loading={busy}>Save</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
