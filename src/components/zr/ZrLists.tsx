'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { Check, LogOut, Plus, Save } from 'lucide-react'
import { leaveZone, saveList } from '@/actions/zr'
import { Button, cn } from '@/components/ui/Button'
import { formatIST } from '@/lib/utils/dateUtils'
import { batchOptions } from '@/lib/zones'
import { checkEvents, checkTeams, cleanTeams, MOST_TEAMS, type Person, type ZrEvent, type ZrList, type ZrTeam } from '@/lib/zrShared'

const isTeam = (event: ZrEvent) => event.participation_type === 'team'
const nobody = (leader: boolean): Person => ({ name: '', email: '', phone: '', batch: '', leader, details: {} })
const membersOf = (event: ZrEvent) => (isTeam(event) ? event.team_size_max ?? 4 : 1)

/** Fills a list up with empty places: as many teams as the zone may send, each with as many members as a team may have. */
function withPlaces(teams: ZrTeam[], event: ZrEvent, places: number): ZrTeam[] {
  const all = teams.map((t) => ({ ...t, people: [...t.people, ...Array.from({ length: Math.max(0, membersOf(event) - t.people.length) }, () => nobody(false))] }))
  while (all.length < places) all.push({ id: crypto.randomUUID(), name: '', people: Array.from({ length: membersOf(event) }, (_, i) => nobody(i === 0)) })
  return all
}

type Sheet = { teams: ZrTeam[]; saved: ZrTeam[]; version: number; dirty: boolean; populated: number | null }

export function ZrLists({ events, lists, late }: { events: ZrEvent[]; lists: ZrList[]; late: string[] }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [open, setOpen] = useState(events[0]?.id ?? '')
  const [message, setMessage] = useState<{ error?: string; done?: string }>({})
  const [sheets, setSheets] = useState<Record<string, Sheet>>(() => Object.fromEntries(events.map((e) => {
    const list = lists.find((l) => l.event_id === e.id)
    const saved = cleanTeams(list?.teams ?? [], e)
    return [e.id, { teams: withPlaces(saved, e, e.teams_per_zone ?? 1), saved, version: list?.version ?? 0, dirty: false, populated: list?.populated_version ?? null }]
  })))
  const unsaved = Object.values(sheets).some((s) => s.dirty)

  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  const event = events.find((e) => e.id === open)
  if (!event) return <p className="slab p-6">No event takes a list yet.</p>
  const sheet = sheets[event.id]
  const team = isTeam(event)
  const closed = late.includes(event.id)

  const problemsOf = (e: ZrEvent) => {
    const saved = sheets[e.id].saved
    return [...checkTeams(saved, e), ...checkEvents(saved, events.filter((o) => o.id !== e.id).map((o) => ({ title: o.title, teams: sheets[o.id].saved })))]
  }
  const problems = problemsOf(event)
  const change = (teams: ZrTeam[]) => { setMessage({}); setSheets((all) => ({ ...all, [event.id]: { ...all[event.id], teams, dirty: true } })) }
  const setTeam = (at: number, next: Partial<ZrTeam>) => change(sheet.teams.map((t, i) => (i === at ? { ...t, ...next } : t)))
  const setPerson = (at: number, n: number, next: Partial<Person>) => setTeam(at, { people: sheet.teams[at].people.map((p, i) => (i === n ? { ...p, ...next } : p)) })

  const save = () => start(async () => {
    setMessage({})
    const sent = cleanTeams(sheet.teams, event)
    const answer = await saveList(event.id, sent, sheet.version).catch(() => ({ error: 'The internet connection broke. Nothing was saved, try again', version: undefined }))
    if (answer.error || !answer.version) { setMessage({ error: answer.error }); return }
    setSheets((all) => ({ ...all, [event.id]: { ...all[event.id], saved: sent, version: answer.version!, dirty: false } }))
    setMessage({ done: `${event.title} is saved.` })
  })

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Events" className="flex flex-wrap gap-2">
        {events.map((e) => {
          const s = sheets[e.id]
          const ready = s.saved.length > 0 && !problemsOf(e).length
          return (
            <button key={e.id} type="button" aria-current={e.id === open ? 'page' : undefined} disabled={busy} onClick={() => { setOpen(e.id); setMessage({}) }}
              className={cn('flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-left text-sm font-bold', e.id === open ? 'bg-nova-primary text-white' : 'bg-white hover:bg-nova-ink/5')}>
              {ready && <Check size={16} aria-label="Complete" />}
              {e.title}
              <span className="whitespace-nowrap font-normal opacity-80">{s.saved.length}{e.teams_per_zone ? ` / ${e.teams_per_zone}` : ''}{s.dirty ? ' · not saved' : ''}</span>
            </button>
          )
        })}
      </nav>

      <section className="slab p-5 sm:p-7">
        <h2 className="font-display text-3xl">{event.title}</h2>
        <p className="mt-1 text-nova-text-dim">
          {event.teams_per_zone ? `Your zone can send ${event.teams_per_zone} ${team ? (event.teams_per_zone === 1 ? 'team' : 'teams') : (event.teams_per_zone === 1 ? 'student' : 'students')}` : `Add every ${team ? 'team' : 'student'} of your zone`}
          {team && `, with ${event.team_size_min === event.team_size_max ? event.team_size_max : `${event.team_size_min ?? 1} to ${membersOf(event)}`} members in each`}.
          {event.deadline && <> Save by <strong className="text-nova-text">{formatIST(event.deadline, 'd MMM, h:mm a')}</strong>.</>}
        </p>
        {closed && <p className="mt-4 rounded-md bg-amber-100 p-3 text-sm font-semibold text-amber-900">The time for this event is over, so the list can no longer be changed here. Ask the Nova team if something is wrong.</p>}

        <fieldset disabled={closed || busy} className="mt-6 flex min-w-0 flex-col gap-8">
          <legend className="sr-only">{event.title} list</legend>
          {sheet.teams.map((t, at) => (
            <div key={t.id} role="group" aria-label={`${team ? 'Team' : 'Student'} ${at + 1}`} className="border-t border-nova-ink/10 pt-5">
              <h3 className="font-bold">{team ? 'Team' : 'Student'} {at + 1}</h3>
              {team && <label className="mt-2 flex max-w-sm flex-col gap-1 text-sm font-semibold">Team name
                <input className="nova-input" value={t.name} maxLength={80} onChange={(e) => setTeam(at, { name: e.target.value })} /></label>}
              {t.people.map((p, n) => {
                const cell = 'flex min-w-0 flex-col gap-1 text-sm font-semibold'
                return (
                  <div key={n} role="group" aria-label={team ? `Member ${n + 1}` : 'Details'} className="mt-4 rounded-md bg-nova-bg p-4">
                    {team && (
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-bold">Member {n + 1}{n >= (event.team_size_min ?? 1) && <span className="font-normal text-nova-text-dim"> (optional)</span>}</span>
                        <label className="flex cursor-pointer items-center gap-2 font-semibold"><input type="radio" name={`leader-${at}`} checked={p.leader}
                          onChange={() => setTeam(at, { people: t.people.map((q, i) => ({ ...q, leader: i === n })) })} /> Team leader</label>
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className={cell}>Full name<input className="nova-input" value={p.name} maxLength={80} onChange={(e) => setPerson(at, n, { name: e.target.value })} /></label>
                      <label className={cell}>IIMB email<input className="nova-input" type="email" value={p.email} maxLength={120} placeholder="name@iimb.ac.in" onChange={(e) => setPerson(at, n, { email: e.target.value })} /></label>
                      <label className={cell}>Phone<input className="nova-input" type="tel" value={p.phone} maxLength={20} onChange={(e) => setPerson(at, n, { phone: e.target.value })} /></label>
                      <label className={cell}>Batch<select className="nova-input cursor-pointer" value={p.batch} onChange={(e) => setPerson(at, n, { batch: e.target.value })}>
                        {batchOptions.map((o) => <option key={o.value} value={o.value}>{o.value ? o.label : 'Choose'}</option>)}</select></label>
                      {event.list_columns.map((c) => <label key={c} className={cell}>{c}<input className="nova-input" value={p.details[c] ?? ''} maxLength={200} onChange={(e) => setPerson(at, n, { details: { ...p.details, [c]: e.target.value } })} /></label>)}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
          {!event.teams_per_zone && sheet.teams.length < MOST_TEAMS && (
            <div><Button type="button" variant="outline" icon={<Plus size={16} />} onClick={() => change(withPlaces(sheet.teams, event, sheet.teams.length + 1))}>Add another {team ? 'team' : 'student'}</Button></div>
          )}
        </fieldset>

        <div className="mt-6 flex flex-col gap-3" aria-live="polite">
          {message.error && <p role="alert" className="rounded-md bg-red-100 p-4 text-sm font-semibold text-red-900">{message.error}</p>}
          {message.done && <p className="rounded-md bg-green-100 p-4 text-sm font-semibold text-green-900">{message.done} {problems.length ? 'It is not complete yet, see below.' : sheet.saved.length ? 'Everything is filled in correctly.' : 'The list is empty.'}</p>}
          {!sheet.dirty && sheet.saved.length > 0 && problems.length > 0 && (
            <div className="rounded-md bg-amber-100 p-4 text-sm text-amber-900">
              <p className="font-bold">Still to fix before the deadline</p>
              <ul className="mt-1 list-disc pl-5">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </div>
          )}
          {!sheet.dirty && !!sheet.populated && sheet.populated === sheet.version && <p className="text-sm font-semibold text-green-800">The Nova team has added this list to the registrations.</p>}
        </div>
        {!closed && <Button className="mt-4" size="lg" icon={<Save size={18} />} loading={busy} disabled={!sheet.dirty} onClick={save}>{sheet.dirty ? `Save ${event.title}` : 'Nothing new to save'}</Button>}
      </section>

      <div><Button variant="ghost" icon={<LogOut size={16} />} onClick={() => {
        if (unsaved && !confirm('Some names are not saved yet. Leave anyway?')) return
        start(async () => { await leaveZone().catch(() => {}); router.refresh() })
      }}>Close my zone on this device</Button></div>
    </div>
  )
}
