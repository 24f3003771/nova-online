'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Bar, Tiles } from '@/components/ui/Insight'
import { Select } from '@/components/ui/Input'
import { phoneText } from '@/lib/interest'
import { BATCHES, ZONES, zoneName } from '@/lib/zones'
import type { UniqueCount } from '@/lib/outsideSignups'
import { highest } from '@/lib/zrInsights'

export type InterestRow = { id: string; event_id: string; full_name: string; email: string; phone: string; zone: string; batch: string; created_at: string }

export function InterestAdmin({ unique, events, rows }: { unique: UniqueCount; events: { id: string; title: string }[]; rows: InterestRow[] }) {
  const [event, setEvent] = useState('')
  const [zone, setZone] = useState('')
  const [batch, setBatch] = useState('')
  const titleOf = (id: string) => events.find((e) => e.id === id)?.title ?? ''
  const ofEvent = rows.filter((r) => !event || r.event_id === event)
  const shown = ofEvent.filter((r) => (!zone || r.zone === zone) && (!batch || r.batch === batch))

  // The server makes the file: a sheet with everyone, then one for each event
  const download = (ofZone: string, ofBatch: string) => { window.location.href = `/api/admin/interest-list?${new URLSearchParams({ event, zone: ofZone, batch: ofBatch })}` }
  const zoneMost = highest(unique.zones, (z) => z.total), batchMost = highest([...BATCHES], (b) => unique.batches[b] ?? 0)
  const chosen = events.map((e) => ({ ...e, students: unique.form.events[e.id] ?? 0 })).sort((a, b) => b.students - a.students)
  const about = event ? titleOf(event) : 'All events'

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:p-8">
      <header>
        <h1 className="font-display text-4xl">Interest</h1>
        <p className="mt-1 max-w-3xl text-nova-text-dim">Students who would like to take part. Anyone can fill in the form and the emails are not verified, so the Zonal Representative should check each person before choosing the final names. Each download is an Excel file with a sheet for every event.</p>
      </header>

      <section className="slab p-5 sm:p-6" aria-labelledby="unique">
        <h2 id="unique" className="font-display text-2xl">Unique students</h2>
        <p className="mt-1 text-sm text-nova-text-dim">Each student counts once, however many events they chose. {unique.sources.length ? `From the form on the website and ${unique.sources.join(', ')}.` : 'From the form on the website.'}</p>
        <Tiles items={[{ label: 'All batches', value: unique.total }, ...BATCHES.map((b) => ({ label: b as string, value: unique.batches[b] ?? 0 }))]} />
        {zoneMost.length > 0 && batchMost.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 pl-5">
            <li><strong>Most interest:</strong> {zoneMost.map((z) => zoneName(z.zone)).join(', ')}, {zoneMost[0].total} students</li>
            <li><strong>Biggest batch:</strong> {batchMost.join(', ')}, {unique.batches[batchMost[0]]} students</li>
          </ul>
        )}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <caption className="sr-only">Unique students by zone and batch</caption>
            <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Zone</th><th scope="col" className="w-2/5">Students</th>{BATCHES.map((b) => <th key={b} scope="col" className="px-2 text-right">{b}</th>)}</tr></thead>
            <tbody>{unique.zones.map(({ zone, batches, total }) => (
              <tr key={zone} className="border-b border-nova-ink/10">
                <th scope="row" className="py-2 font-semibold">{zoneName(zone)}</th>
                <td><Bar value={total} most={zoneMost[0]?.total ?? 0} /></td>
                {BATCHES.map((b) => <td key={b} className="px-2 text-right tabular-nums">{batches[b] ?? 0}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="slab p-5 sm:p-6" aria-labelledby="choices">
        <h2 id="choices" className="font-display text-2xl">What they chose</h2>
        <p className="mt-1 text-sm text-nova-text-dim">Only from the form on the website. The lists of the Zonal Representatives are saved here without the events.</p>
        <Tiles items={[{ label: 'Students on the form', value: unique.form.total }, ...['One event', 'Two events', 'Three or more'].map((label, i) => ({ label, value: unique.form.picks[i] }))]} />
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <caption className="sr-only">Students interested in each event, most first</caption>
            <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Event</th><th scope="col" className="w-3/5">Students</th></tr></thead>
            <tbody>{chosen.map((e) => (
              <tr key={e.id} className="border-b border-nova-ink/10"><th scope="row" className="py-2 pr-3 font-semibold">{e.title}</th><td><Bar value={e.students} most={chosen[0]?.students ?? 0} /></td></tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="slab p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select label="Event" options={[{ value: '', label: 'All events' }, ...events.map((e) => ({ value: e.id, label: e.title }))]} value={event} onChange={(e) => setEvent(e.target.value)} />
          <Select label="Zone" options={[{ value: '', label: 'All zones' }, ...ZONES.map((z) => ({ value: z as string, label: zoneName(z) }))]} value={zone} onChange={(e) => setZone(e.target.value)} />
          <Select label="Batch" options={[{ value: '', label: 'All batches' }, ...BATCHES.map((b) => ({ value: b as string, label: b as string }))]} value={batch} onChange={(e) => setBatch(e.target.value)} />
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <caption className="mb-2 text-left font-bold">{about}: entries of the website form, by zone and batch</caption>
            <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Zone</th>{BATCHES.map((b) => <th key={b} scope="col" className="px-2 text-right">{b}</th>)}<th scope="col" className="px-2 text-right">Total</th><th scope="col" className="text-right">List for the ZR</th></tr></thead>
            <tbody>
              {ZONES.map((z) => {
                const list = ofEvent.filter((r) => r.zone === z)
                return (
                  <tr key={z} className="border-b border-nova-ink/10">
                    <th scope="row" className="py-2 font-semibold">{zoneName(z)}</th>
                    {BATCHES.map((b) => <td key={b} className="px-2 text-right tabular-nums">{list.filter((r) => r.batch === b).length}</td>)}
                    <td className="px-2 text-right font-bold tabular-nums">{list.length}</td>
                    <td className="py-1 text-right"><Button size="sm" variant="ghost" icon={<Download size={14} />} disabled={!list.length} aria-label={`Download the list of ${zoneName(z)}`} onClick={() => download(z, '')}>Download</Button></td>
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
          <Button variant="outline" icon={<Download size={16} />} disabled={!shown.length} onClick={() => download(zone, batch)}>Download as Excel</Button>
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
