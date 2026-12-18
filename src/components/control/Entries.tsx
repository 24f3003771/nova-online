'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { ArrowDown, ArrowUp, Crown, Download, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { downloadCsv } from '@/components/control/Roster'
import { removeSlot, saveSlot, setRound, type SlotForm } from '@/actions/roster'
import { FIELD_TYPES, type Entry, type Field, type FieldType, type Slot, type Submission } from '@/lib/rosterShared'
import { formatIST } from '@/lib/utils/dateUtils'
import { ZONES, zoneName } from '@/lib/zones'

/** For datetime-local boxes: the time in this browser (India), without seconds. */
const local = (isoText: string) => { const d = new Date(isoText); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }
const stateOf = (s: Slot) => { const now = Date.now(); return now < +new Date(s.opens_at) ? 'Opens later' : now > +new Date(s.closes_at) ? 'Closed' : 'Open now' }

/** The control room tab of one event: who is on the lists, the shortlist, and what each slot brought in. */
export function Entries({ eventId, eventTitle, team, entries, slots, submissions }: { eventId: string; eventTitle: string; team: boolean; entries: Entry[]; slots: Slot[]; submissions: Submission[] }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [message, setMessage] = useState('')
  const [ticked, setTicked] = useState<string[]>([])
  const [round, setRoundTo] = useState(2)
  const [editing, setEditing] = useState<SlotForm | null>(null)
  const word = team ? 'team' : 'person'

  const run = (step: () => Promise<{ error?: string }>, after?: () => void) => {
    setMessage('')
    start(async () => {
      const answer = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (answer.error) setMessage(answer.error)
      else { after?.(); router.refresh() }
    })
  }
  const tick = (id: string) => setTicked(ticked.includes(id) ? ticked.filter((t) => t !== id) : [...ticked, id])

  const csv = (slot: Slot) => {
    const shown = entries.filter((e) => e.round >= slot.round)
    downloadCsv(`${eventTitle} - ${slot.title}`, [
      ['Zone', team ? 'Team' : 'Name', 'Members', 'Round', 'Handed in', 'By', ...slot.fields.map((f) => f.label)],
      ...shown.map((e) => {
        const s = submissions.find((x) => x.slot_id === slot.id && x.entry_id === e.id)
        return [zoneName(e.zone), e.name, e.members.map((m) => m.full_name).join(', '), e.round, s ? formatIST(s.submitted_at, 'PPp') : 'No', s?.submitted_by ?? '', ...slot.fields.map((f) => s?.answers[f.key] ?? '')]
      }),
    ])
  }

  return (
    <div className="flex flex-col gap-8">
      {message && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{message}</p>}

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3 className="font-display text-2xl">On the lists</h3>
          <p className="text-sm text-nova-text-dim">{entries.length} {team ? 'teams' : 'people'}. The website admin puts the lists from the ZRs in, under Registrations.</p>
        </div>
        {entries.length === 0 ? <p className="mt-2 text-nova-text-dim">Nobody yet.</p> : (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-nova-bg p-3 text-sm">
              <span className="font-semibold">{ticked.length} ticked.</span>
              <span>Move them to round</span>
              <select className="nova-input w-20 py-1" value={round} onChange={(e) => setRoundTo(Number(e.target.value))} aria-label="Round">
                {[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <Button size="sm" loading={busy} disabled={!ticked.length} onClick={() => run(() => setRound(eventId, ticked, round), () => setTicked([]))}>Move</Button>
              <span className="text-nova-text-dim">Round 2 and up is the shortlist: a slot for a later round opens only to them.</span>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead><tr className="border-b border-nova-ink/15"><th className="w-8 py-2"><span className="sr-only">Tick</span></th><th>Zone</th><th>{team ? 'Team' : 'Name'}</th>{team && <th>Members</th>}<th>Round</th></tr></thead>
                <tbody>
                  {ZONES.flatMap((z) => entries.filter((e) => e.zone === z)).map((e) => (
                    <tr key={e.id} className="border-b border-nova-ink/10 align-top">
                      <td className="py-2"><input type="checkbox" className="h-4 w-4 accent-nova-primary" checked={ticked.includes(e.id)} onChange={() => tick(e.id)} aria-label={`Tick ${e.name}`} /></td>
                      <td className="py-2 pr-3">{zoneName(e.zone)}</td>
                      <td className="py-2 pr-3 font-semibold">{e.name}</td>
                      {team && <td className="py-2 pr-3">{e.members.map((m) => <span key={m.id} className="mr-2 inline-flex items-center gap-1">{m.leader && <Crown size={12} className="text-amber-600" aria-label="Leader" />}{m.full_name}</span>)}</td>}
                      <td className="py-2">{e.round > 1 ? <span className="badge-approved">Round {e.round}</span> : '1'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-2xl">Submissions</h3>
          <Button icon={<Plus size={16} />} onClick={() => setEditing({ title: '', instructions: '', opens_at: local(new Date().toISOString()), closes_at: local(new Date(Date.now() + 86400000).toISOString()), round: 1, fields: [{ key: '', label: 'Link', type: 'link', required: true, private: false, help: '' }] })}>
            New submission
          </Button>
        </div>
        {slots.length === 0 && <p className="text-nova-text-dim">No submissions yet. Add one for each thing the {team ? 'teams' : 'participants'} hand in, with its own fields.</p>}
        {slots.map((slot) => {
          const due = entries.filter((e) => e.round >= slot.round)
          const got = submissions.filter((s) => s.slot_id === slot.id)
          return (
            <article key={slot.id} className="rounded-md border border-nova-ink/15 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="text-lg font-bold">{slot.title} <span className="ml-1 text-sm font-normal text-nova-text-dim">{stateOf(slot)}</span></h4>
                  <p className="text-sm text-nova-text-dim">
                    {formatIST(slot.opens_at, 'PPp')} to {formatIST(slot.closes_at, 'PPp')}. {slot.round > 1 ? `Round ${slot.round} only. ` : ''}{got.length} of {due.length} handed in.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={() => csv(slot)}>Excel (CSV)</Button>
                  <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditing({ ...slot, opens_at: local(slot.opens_at), closes_at: local(slot.closes_at) })}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-red-700" icon={<Trash2 size={14} />} loading={busy} onClick={() => { if (confirm(`Remove ${slot.title}?`)) run(() => removeSlot(eventId, slot.id)) }}>Remove</Button>
                </div>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead><tr className="border-b border-nova-ink/15"><th className="py-2 pr-3">{team ? 'Team' : 'Name'}</th>{slot.fields.map((f) => <th key={f.key} className="pr-3">{f.label}{f.private && ' 🔒'}</th>)}<th>Handed in</th></tr></thead>
                  <tbody>
                    {ZONES.flatMap((z) => due.filter((e) => e.zone === z)).map((e) => {
                      const s = got.find((x) => x.entry_id === e.id)
                      return (
                        <tr key={e.id} className="border-b border-nova-ink/10 align-top">
                          <td className="py-2 pr-3"><span className="font-semibold">{e.name}</span><span className="block text-nova-text-dim">{zoneName(e.zone)}</span></td>
                          {slot.fields.map((f) => {
                            const v = s?.answers[f.key]
                            return <td key={f.key} className="max-w-[260px] break-words py-2 pr-3">{!v ? '' : f.type === 'link' || f.type === 'github' ? <a href={v} target="_blank" rel="noreferrer" className="text-nova-primary underline">{v}</a> : <span className="whitespace-pre-line">{v}</span>}</td>
                          })}
                          <td className="py-2">{s ? <><span className="badge-approved">Yes</span><span className="block text-nova-text-dim">{s.submitted_by}, {formatIST(s.submitted_at, 'PPp')}</span></> : <span className="badge-pending">Not yet</span>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </article>
          )
        })}
      </section>

      <Modal open={!!editing} onClose={() => setEditing(null)} size="lg" title={editing?.id ? 'Edit the submission' : 'New submission'}>
        {editing && <SlotEditor form={editing} word={word} busy={busy} error={message}
          onChange={setEditing} onSave={() => run(() => saveSlot(eventId, { ...editing, opens_at: new Date(editing.opens_at).toISOString(), closes_at: new Date(editing.closes_at).toISOString() }), () => setEditing(null))} />}
      </Modal>
    </div>
  )
}

function SlotEditor({ form, word, busy, error, onChange, onSave }: { form: SlotForm; word: string; busy: boolean; error: string; onChange: (f: SlotForm) => void; onSave: () => void }) {
  const set = (patch: Partial<SlotForm>) => onChange({ ...form, ...patch })
  const setField = (i: number, patch: Partial<Field>) => set({ fields: form.fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) })
  const move = (i: number, by: number) => { const f = [...form.fields]; [f[i], f[i + by]] = [f[i + by], f[i]]; set({ fields: f }) }
  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); onSave() }}>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Name<input className="nova-input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Final submission" required maxLength={80} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">Instructions <span className="font-normal text-nova-text-dim">Shown above the form</span>
        <textarea className="nova-input min-h-[80px]" value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} maxLength={2000} /></label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">Opens<input type="datetime-local" className="nova-input" value={form.opens_at} onChange={(e) => set({ opens_at: e.target.value })} required /></label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">Closes<input type="datetime-local" className="nova-input" value={form.closes_at} onChange={(e) => set({ closes_at: e.target.value })} required /></label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">Who hands it in
          <select className="nova-input" value={form.round} onChange={(e) => set({ round: Number(e.target.value) })}>
            <option value={1}>Everyone on the list</option>
            {[2, 3, 4, 5].map((r) => <option key={r} value={r}>Only round {r} (shortlist)</option>)}
          </select>
        </label>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold">What each {word} fills in</legend>
        {form.fields.map((f, i) => (
          <div key={i} className="grid gap-2 rounded-md bg-nova-bg p-3 sm:grid-cols-[1fr_150px_auto]">
            <input className="nova-input" value={f.label} onChange={(e) => setField(i, { label: e.target.value })} placeholder="PPT link" aria-label={`Field ${i + 1} name`} required maxLength={80} />
            <select className="nova-input" value={f.type} onChange={(e) => setField(i, { type: e.target.value as FieldType })} aria-label={`Field ${i + 1} kind`}>
              {Object.entries(FIELD_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <div className="flex items-center gap-1">
              <button type="button" className="rounded p-2 hover:bg-white disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Up"><ArrowUp size={15} /></button>
              <button type="button" className="rounded p-2 hover:bg-white disabled:opacity-30" disabled={i === form.fields.length - 1} onClick={() => move(i, 1)} aria-label="Down"><ArrowDown size={15} /></button>
              <button type="button" className="rounded p-2 text-red-700 hover:bg-white disabled:opacity-30" disabled={form.fields.length === 1} onClick={() => set({ fields: form.fields.filter((_, j) => j !== i) })} aria-label="Remove field"><X size={15} /></button>
            </div>
            <input className="nova-input sm:col-span-2" value={f.help} onChange={(e) => setField(i, { help: e.target.value })} placeholder="Help under the box (optional)" aria-label={`Field ${i + 1} help`} maxLength={200} />
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-1.5"><input type="checkbox" className="h-4 w-4 accent-nova-primary" checked={f.required} onChange={(e) => setField(i, { required: e.target.checked })} />Needed</label>
              <label className="flex items-center gap-1.5" title="Only the organisers see it, never the judges"><input type="checkbox" className="h-4 w-4 accent-nova-primary" checked={f.private} onChange={(e) => setField(i, { private: e.target.checked })} />Organisers only</label>
            </div>
          </div>
        ))}
        {form.fields.length < 12 && (
          <div><Button type="button" variant="outline" size="sm" icon={<Plus size={14} />} onClick={() => set({ fields: [...form.fields, { key: '', label: '', type: 'link', required: false, private: false, help: '' }] })}>Add a field</Button></div>
        )}
      </fieldset>
      {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{error}</p>}
      <div className="flex gap-3"><Button type="submit" loading={busy}>Save</Button><Button type="button" variant="ghost" onClick={() => onChange(null as any)}>Cancel</Button></div>
    </form>
  )
}
