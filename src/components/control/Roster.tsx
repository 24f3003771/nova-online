'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import { Crown, Download, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { importRoster, importRosterFile, removeEntry, setListColumns } from '@/actions/roster'
import type { Entry } from '@/lib/rosterShared'
import { ZONES, zoneName } from '@/lib/zones'

type EventInfo = { id: string; title: string; participation_type: string; team_size_min: number | null; team_size_max: number | null; teams_per_zone: number | null; list_columns: string[]; entries: number; people: number }

/** Saves a table as a CSV file the browser downloads. */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${name}.csv` })
  a.click()
  URL.revokeObjectURL(a.href)
}

export function RosterClient({ events, event, entries, accounts, mayEnter }: { events: EventInfo[]; event: EventInfo | null; entries: Entry[]; accounts: string[]; mayEnter: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [text, setText] = useState('')
  const [columns, setColumns] = useState((event?.list_columns ?? []).join(', '))
  const [file, setFile] = useState<File | null>(null)
  const fileBox = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ error?: string; done?: string }>({})
  const team = event?.participation_type === 'team'
  const hasAccount = new Set(accounts)

  const run = (step: () => Promise<{ error?: string; done?: string }>, after?: () => void) => {
    setMessage({})
    start(async () => {
      const answer = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      setMessage(answer)
      if (!answer.error) { after?.(); router.refresh() }
    })
  }

  const download = () => {
    if (!event) return
    const keys = Array.from(new Set(entries.flatMap((e) => e.members.flatMap((m) => Object.keys(m.details)))))
    downloadCsv(`${event.title} - list`, [
      ['Zone', team ? 'Team' : '', 'Name', 'Email', 'Phone', 'Batch', 'Leader', 'Round', 'Has an account', ...keys].filter((h, i) => team || i !== 1),
      ...entries.flatMap((e) => e.members.map((m) => [zoneName(e.zone), team ? e.name : '', m.full_name, m.email, m.phone, m.batch, m.leader ? 'Yes' : '', e.round,
        hasAccount.has(m.email) ? 'Yes' : 'No', ...keys.map((k) => m.details[k] ?? '')].filter((_, i) => team || i !== 1))),
    ])
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:p-8">
      <header>
        <h1 className="font-display text-4xl">Registrations</h1>
        <p className="mt-1 max-w-3xl text-nova-text-dim">
          Each Zonal Representative sends the names for each event. They go in here, and the students only log in: they see their team, and hand in their work there.
          Students cannot sign up for events or make teams themselves.
        </p>
      </header>

      <nav aria-label="Events" className="flex flex-wrap gap-2">
        {events.map((e) => (
          <Link key={e.id} href={`/admin/registrations?event=${e.id}`} aria-current={e.id === event?.id ? 'page' : undefined}
            className={`rounded-full px-4 py-2 text-sm font-bold ${e.id === event?.id ? 'bg-nova-primary text-white' : 'bg-white hover:bg-nova-bg'}`}>
            {e.title} <span className="font-normal opacity-80">· {e.entries}</span>
          </Link>
        ))}
      </nav>

      {!event ? <p className="slab p-6">No event takes a list yet.</p> : (
        <>
          <section className="slab p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-3xl">{event.title}</h2>
                <ul className="mt-2 flex flex-wrap gap-2 text-sm font-semibold">
                  <li className="rounded-full bg-nova-bg px-3 py-1">{team ? `Team of ${event.team_size_min ?? 1}${event.team_size_max && event.team_size_max !== event.team_size_min ? ` to ${event.team_size_max}` : ''}` : 'Individual'}</li>
                  {event.teams_per_zone ? <li className="rounded-full bg-nova-bg px-3 py-1">{event.teams_per_zone} {team ? (event.teams_per_zone === 1 ? 'team' : 'teams') : 'people'} from each zone</li> : null}
                  <li className="rounded-full bg-nova-bg px-3 py-1">On the list: {event.entries} {team ? (event.entries === 1 ? 'team' : 'teams') : (event.entries === 1 ? 'person' : 'people')}{team ? `, ${event.people} people` : ''}</li>
                </ul>
              </div>
              {entries.length > 0 && <Button variant="outline" icon={<Download size={16} />} onClick={download}>Download as Excel (CSV)</Button>}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              {ZONES.map((z) => {
                const n = entries.filter((e) => e.zone === z).length
                const full = event.teams_per_zone ? n >= event.teams_per_zone : n > 0
                return <p key={z} className={`flex items-baseline justify-between rounded-md px-3 py-2 ${full ? 'bg-green-100 text-green-900' : 'bg-nova-bg'}`}><span className="font-semibold">{zoneName(z)}</span><span className="font-bold">{n}{event.teams_per_zone ? ` / ${event.teams_per_zone}` : ''}</span></p>
              })}
            </div>
          </section>

          <section className="slab p-5 sm:p-6">
            <h2 className="font-display text-2xl">1. The Excel format for the ZRs</h2>
            <p className="mt-1 text-sm text-nova-text-dim">
              Send this file to every Zonal Representative. It has the columns of {event.title}: Zone, {team && 'Team, '}Name, Email, Phone, Batch{team && ', Leader'}
              {event.list_columns.length > 0 && `, ${event.list_columns.join(', ')}`}, with dropdowns for the zone and batch, and a sheet that says how to fill it.
            </p>
            {mayEnter && (
              <div className="mt-4 flex max-w-2xl flex-wrap items-end gap-3">
                <label className="flex min-w-[260px] flex-1 flex-col gap-1.5 text-sm font-semibold">
                  Extra columns this event needs <span className="font-normal text-nova-text-dim">Comma between them, such as BGMI ID, In-game name. Every row must fill them.</span>
                  <input className="nova-input" value={columns} onChange={(e) => setColumns(e.target.value)} placeholder="None" maxLength={400} />
                </label>
                <Button variant="outline" loading={busy} disabled={columns === event.list_columns.join(', ')} onClick={() => run(() => setListColumns(event.id, columns))}>Save columns</Button>
              </div>
            )}
            <a href={`/api/admin/roster-template?event=${event.id}`} className="nova-btn-primary mt-4 inline-flex"><FileSpreadsheet size={16} aria-hidden="true" /> Download the Excel format</a>
          </section>

          {mayEnter && (
            <section className="slab p-5 sm:p-6">
              <h2 className="font-display text-2xl">2. Add the filled list</h2>
              <p className="mt-1 text-sm text-nova-text-dim">
                Upload the file a ZR sent back, or copy its rows (heading row included) and paste them. Every row is checked: the zone, the IIMB email, the team size
                {event.teams_per_zone ? ', the number from each zone' : ''}, and that nobody is in two teams. If anything is wrong, nothing is added and you see every problem.
                The emails are let in to sign up, so a student without an account can make one.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input ref={fileBox} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="The filled Excel file"
                  className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-nova-bg file:px-4 file:py-2 file:font-bold" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <Button icon={<Upload size={16} />} loading={busy} disabled={!file}
                  onClick={() => { const form = new FormData(); form.set('file', file!); run(() => importRosterFile(event.id, form), () => { setFile(null); if (fileBox.current) fileBox.current.value = '' }) }}>Check and add the file</Button>
              </div>
              <p className="mt-4 text-sm font-semibold">Or paste the rows</p>
              <textarea className="nova-input mt-1 min-h-[140px] font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} aria-label="The list"
                placeholder={[['Zone', ...(team ? ['Team'] : []), 'Name', 'Email', 'Phone', 'Batch', ...(team ? ['Leader'] : []), ...event.list_columns].join('\t'),
                  ['North Zone 1', ...(team ? ['Bulls'] : []), 'Riya Sharma', 'riya.sharma26@iimb.ac.in', '98xxxxxxxx', 'Batch 3', ...(team ? ['Yes'] : []), ...event.list_columns.map(() => '…')].join('\t')].join('\n')} />
              <div className="mt-3"><Button icon={<Upload size={16} />} loading={busy} disabled={!text.trim()} onClick={() => run(() => importRoster(event.id, text), () => setText(''))}>Check and add the rows</Button></div>
            </section>
          )}

          {message.error && <p role="alert" className="whitespace-pre-line rounded-md bg-red-100 p-4 text-sm font-semibold text-red-900">{message.error}</p>}
          {message.done && <p role="status" className="rounded-md bg-green-100 p-4 text-sm font-semibold text-green-900">{message.done}</p>}

          <section className="flex flex-col gap-3">
            {entries.length === 0 && <p className="slab p-6 text-nova-text-dim">Nobody on the list yet.</p>}
            {ZONES.map((z) => entries.filter((e) => e.zone === z)).filter((list) => list.length).map((list) => (
              <div key={list[0].zone} className="slab p-5">
                <h3 className="font-display text-2xl">{zoneName(list[0].zone)}</h3>
                <ul className="mt-2 divide-y divide-nova-ink/10">
                  {list.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                      <div className="min-w-0">
                        {team && <p className="font-bold">{e.name} {e.round > 1 && <span className="badge-approved ml-1">Round {e.round}</span>}</p>}
                        <ul className="mt-1 grid gap-1 text-sm">
                          {e.members.map((m) => (
                            <li key={m.id} className="flex flex-wrap items-center gap-x-2">
                              {m.leader && team && <Crown size={14} className="text-amber-600" aria-label="Leader" />}
                              <span className="font-semibold">{m.full_name}</span>
                              <span className="text-nova-text-dim">{m.email}{m.phone && ` · ${m.phone}`}{m.batch && ` · ${m.batch}`}</span>
                              {Object.entries(m.details).map(([k, v]) => <span key={k} className="text-nova-text-dim">· {k}: {v}</span>)}
                              {!hasAccount.has(m.email) && <span className="badge-pending">No account yet</span>}
                              {!team && e.round > 1 && <span className="badge-approved">Round {e.round}</span>}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {mayEnter && (
                        <Button size="sm" variant="ghost" className="text-red-700" icon={<Trash2 size={14} />} loading={busy}
                          onClick={() => { if (confirm(`Take ${e.name} off the list? Anything they handed in goes too.`)) run(() => removeEntry(e.id)) }}>Remove</Button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  )
}
