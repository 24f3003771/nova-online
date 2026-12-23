'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { downloadCsv } from '@/components/control/Roster'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { formatIST } from '@/lib/utils/dateUtils'
import { BATCHES, ZONES, zoneName } from '@/lib/zones'

export type InterestRow = { id: string; event_id: string; full_name: string; email: string; phone: string; zone: string; batch: string; created_at: string }

/** Excel would run a cell that starts like a formula, and anyone can fill in this form */
const safe = (value: string) => (/^[=+\-@]/.test(value) ? `'${value}` : value)
/** '+919812345678' → '+91 98123 45678'. Without the spaces Excel shows it as 9.2E+11 */
const phoneText = (phone: string) => phone.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3').replace(/^(\+\d{3})(\d+)$/, '$1 $2')

export function InterestAdmin({ events, rows }: { events: { id: string; title: string }[]; rows: InterestRow[] }) {
  const [event, setEvent] = useState('')
  const [zone, setZone] = useState('')
  const [batch, setBatch] = useState('')
  const titleOf = (id: string) => events.find((e) => e.id === id)?.title ?? ''
  const ofEvent = rows.filter((r) => !event || r.event_id === event)
  const shown = ofEvent.filter((r) => (!zone || r.zone === zone) && (!batch || r.batch === batch))

  const download = (list: InterestRow[], name: string) => downloadCsv(name, [
    ['Zone', 'Batch', 'Event', 'Name', 'Email', 'WhatsApp', 'Sent'],
    ...ZONES.flatMap((z) => BATCHES.flatMap((b) => list.filter((r) => r.zone === z && r.batch === b)))
      .map((r) => [zoneName(r.zone), r.batch, titleOf(r.event_id), safe(r.full_name), safe(r.email), phoneText(r.phone), formatIST(r.created_at, 'd MMM, h:mm a')]),
  ])
  const about = event ? titleOf(event) : 'All events'

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:p-8">
      <header>
        <h1 className="font-display text-4xl">Interest</h1>
        <p className="mt-1 max-w-3xl text-nova-text-dim">Students who would like to take part. Anyone can fill in the form and the emails are not verified, so the Zonal Representative should check each person before choosing the final names.</p>
      </header>

      <section className="slab p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Event" options={[{ value: '', label: 'All events' }, ...events.map((e) => ({ value: e.id, label: e.title }))]} value={event} onChange={(e) => setEvent(e.target.value)} />
          <Select label="Zone" options={[{ value: '', label: 'All zones' }, ...ZONES.map((z) => ({ value: z as string, label: zoneName(z) }))]} value={zone} onChange={(e) => setZone(e.target.value)} />
          <Select label="Batch" options={[{ value: '', label: 'All batches' }, ...BATCHES.map((b) => ({ value: b as string, label: b as string }))]} value={batch} onChange={(e) => setBatch(e.target.value)} />
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <caption className="mb-2 text-left font-bold">{about}, by zone and batch</caption>
            <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Zone</th>{BATCHES.map((b) => <th key={b} scope="col" className="px-2 text-right">{b}</th>)}<th scope="col" className="px-2 text-right">Total</th><th scope="col" className="text-right">List for the ZR</th></tr></thead>
            <tbody>
              {ZONES.map((z) => {
                const list = ofEvent.filter((r) => r.zone === z)
                return (
                  <tr key={z} className="border-b border-nova-ink/10">
                    <th scope="row" className="py-2 font-semibold">{zoneName(z)}</th>
                    {BATCHES.map((b) => <td key={b} className="px-2 text-right tabular-nums">{list.filter((r) => r.batch === b).length}</td>)}
                    <td className="px-2 text-right font-bold tabular-nums">{list.length}</td>
                    <td className="py-1 text-right"><Button size="sm" variant="ghost" icon={<Download size={14} />} disabled={!list.length} aria-label={`Download the list of ${zoneName(z)}`} onClick={() => download(list, `Interest - ${zoneName(z)} - ${about}`)}>Download</Button></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot><tr><th scope="row" className="py-2">All zones</th>{BATCHES.map((b) => <td key={b} className="px-2 text-right font-bold tabular-nums">{ofEvent.filter((r) => r.batch === b).length}</td>)}<td className="px-2 text-right font-bold tabular-nums">{ofEvent.length}</td><td /></tr></tfoot>
          </table>
        </div>
      </section>

      <section className="slab p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">{shown.length} {shown.length === 1 ? 'entry' : 'entries'}</h2>
          <Button variant="outline" icon={<Download size={16} />} disabled={!shown.length} onClick={() => download(shown, `Interest - ${zone ? zoneName(zone) : 'All zones'} - ${about}`)}>Download as Excel (CSV)</Button>
        </div>
        {!shown.length && <p className="mt-3 text-nova-text-dim">Nobody yet.</p>}
        {ZONES.map((z) => shown.filter((r) => r.zone === z)).filter((list) => list.length).map((list) => (
          <div key={list[0].zone} className="mt-5">
            <h3 className="font-bold">{zoneName(list[0].zone)}</h3>
            {BATCHES.map((b) => list.filter((r) => r.batch === b)).filter((l) => l.length).map((l) => (
              <div key={l[0].batch} className="mt-2">
                <h4 className="text-sm font-semibold text-nova-text-dim">{l[0].batch}</h4>
                <ul className="divide-y divide-nova-ink/10 text-sm">
                  {l.map((r) => (
                    <li key={r.id} className="flex flex-wrap gap-x-3 py-2"><span className="font-semibold">{r.full_name}</span><span className="break-all">{r.email}</span>{r.phone && <span>{phoneText(r.phone)}</span>}{!event && <span className="text-nova-text-dim">{titleOf(r.event_id)}</span>}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </section>
    </div>
  )
}
