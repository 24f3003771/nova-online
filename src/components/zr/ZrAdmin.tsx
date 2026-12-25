'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Copy, DatabaseZap, KeyRound, RefreshCw } from 'lucide-react'
import { makeCodes, populate, type Populated } from '@/actions/zr'
import { Button, cn } from '@/components/ui/Button'
import { ZrInsightsPanel } from '@/components/zr/ZrInsightsPanel'
import { formatIST } from '@/lib/utils/dateUtils'
import { ZONES, zoneName } from '@/lib/zones'
import type { ZrInsights } from '@/lib/zrInsights'
import type { ZrEvent, ZrTeam } from '@/lib/zrShared'

export type ZrRow = { event_id: string; zone: string; teams: ZrTeam[]; saved_at: string; added: boolean; before: boolean; problems: string[] }

/** manage: may make codes and use Populate Data. Without it the page is only for reading and for handing out the codes. */
export function ZrAdmin({ insights, manage, events, rows, codes, link }: { insights: ZrInsights; manage: boolean; events: ZrEvent[]; rows: ZrRow[]; codes: { zone: string; code: string | null }[]; link: string }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [open, setOpen] = useState(events[0]?.id ?? '')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [result, setResult] = useState<{ event: string; zones: Populated[] } | null>(null)
  const event = events.find((e) => e.id === open)
  const team = event?.participation_type === 'team'

  const run = (step: () => Promise<{ error?: string }>) => { setError(''); start(async () => {
    const answer = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
    if (answer.error) setError(answer.error)
    router.refresh()
  }) }
  const copy = async (zone: string, code: string) => {
    try { await navigator.clipboard.writeText(`${zoneName(zone)}\nFill in your names here: ${link}\nYour zone code: ${code}\nPlease do not share this code.`); setCopied(zone) } catch { setError('Copying did not work. Select the code and copy it yourself') }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:p-8">
      <header>
        <h1 className="font-display text-4xl">ZR lists</h1>
        <p className="mt-1 max-w-3xl text-nova-text-dim">Each Zonal Representative opens {link} with their zone code and fills in the names.{manage && ' Populate Data puts them in Registrations and lets those students log in.'}</p>
      </header>
      {error && <p role="alert" className="rounded-md bg-red-100 p-4 text-sm font-semibold text-red-900">{error}</p>}

      <ZrInsightsPanel data={insights} />

      <section className="slab p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Zone codes</h2>
          {manage && codes.some((c) => !c.code) && <Button icon={<KeyRound size={16} />} loading={busy} onClick={() => run(() => makeCodes())}>Make the codes</Button>}
        </div>
        <ul className="mt-3 grid gap-x-8 md:grid-cols-2">
          {codes.map(({ zone, code }) => (
            <li key={zone} className="flex flex-wrap items-center justify-between gap-2 border-b border-nova-ink/10 py-2">
              <span><span className="block text-sm font-semibold">{zoneName(zone)}</span><span className="font-mono">{code ?? 'No code yet'}</span></span>
              {code && <span className="flex gap-1">
                <Button size="sm" variant="outline" icon={<Copy size={14} />} onClick={() => copy(zone, code)}>{copied === zone ? 'Copied' : 'Copy message'}</Button>
                {manage && <Button size="sm" variant="ghost" icon={<RefreshCw size={14} />} disabled={busy} aria-label={`New code for ${zoneName(zone)}`}
                  onClick={() => { if (confirm(`Make a new code for ${zoneName(zone)}? The old code stops working at once. The saved names stay.`)) { setCopied(''); run(() => makeCodes(zone)) } }}>New</Button>}
              </span>}
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Events" className="flex flex-wrap gap-2">
        {events.map((e) => (
          <button key={e.id} type="button" disabled={busy} aria-current={e.id === open ? 'page' : undefined} onClick={() => { setOpen(e.id); setError('') }}
            className={cn('rounded-full px-4 py-2 text-sm font-bold', e.id === open ? 'bg-nova-primary text-white' : 'bg-white hover:bg-nova-bg')}>
            {e.title} <span className="font-normal opacity-80">· {rows.filter((r) => r.event_id === e.id && r.teams.length).length} / {ZONES.length} zones</span>
          </button>
        ))}
      </nav>

      {event && (
        <section className="slab p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-3xl">{event.title}</h2>
            {manage && <Button icon={<DatabaseZap size={16} />} loading={busy} disabled={!rows.some((r) => r.event_id === event.id)}
              onClick={() => { setResult(null); run(async () => { const answer = await populate(event.id); if (answer.zones) setResult({ event: event.id, zones: answer.zones }); return answer }) }}>Populate Data</Button>}
          </div>
          {manage && <p className="mt-1 text-sm text-nova-text-dim">Zones without problems go in. A zone with a problem stays as it was. You can press it again after a ZR changes something.</p>}
          {result?.event === event.id && (
            <ul role="status" className="mt-4 flex flex-col gap-2 text-sm">
              {!result.zones.length && <li className="rounded-md bg-nova-bg p-3">Nothing to add yet.</li>}
              {result.zones.map((z) => (
                <li key={z.zone} className={cn('rounded-md p-3', z.problems ? 'bg-red-100 text-red-900' : 'bg-green-100 text-green-900')}>
                  <strong>{zoneName(z.zone)}:</strong> {z.problems ? 'not added' : `in the registrations, ${z.done}`}
                  {z.problems && <ul className="list-disc pl-5">{z.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
                  {z.note && <p className="mt-1 font-semibold">{z.note}</p>}
                </li>
              ))}
            </ul>
          )}
          <ul className="mt-4 divide-y divide-nova-ink/10">
            {ZONES.map((zone) => {
              const row = rows.find((r) => r.event_id === event.id && r.zone === zone)
              const filled = !!row && (row.teams.length > 0 || row.before)
              const state = !filled ? 'Not filled in' : row.problems.length ? `${row.problems.length} to fix` : row.added ? 'In the registrations' : row.before ? 'Changed, populate again' : 'Ready to populate'
              return (
                <li key={zone} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{zoneName(zone)} <span className="font-normal text-nova-text-dim">{row?.teams.length ?? 0}{event.teams_per_zone ? ` / ${event.teams_per_zone}` : ''}</span></span>
                    <span className={cn('rounded-full px-3 py-1 text-sm font-semibold', !filled ? 'bg-nova-bg' : row.problems.length ? 'bg-red-100 text-red-900' : row.added ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900')}>{state}</span>
                  </div>
                  {filled && (
                    <details className="mt-1 text-sm">
                      <summary className="cursor-pointer text-nova-text-dim">See the list, saved {formatIST(row.saved_at, 'd MMM, h:mm a')}</summary>
                      {row.problems.length > 0 && <ul className="mt-2 list-disc pl-5 text-red-900">{row.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}
                      {row.teams.map((t) => (
                        <div key={t.id} className="mt-2">
                          {team && <p className="font-bold">{t.name || 'No team name'}</p>}
                          <ul>{t.people.map((p, i) => <li key={i} className="break-words">{[p.name || 'No name', p.email, p.phone, p.batch, team && p.leader ? 'Leader' : '', ...Object.entries(p.details).map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join(' · ')}</li>)}</ul>
                        </div>
                      ))}
                    </details>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
