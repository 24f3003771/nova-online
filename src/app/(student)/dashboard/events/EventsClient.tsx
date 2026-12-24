'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BookOpen, Clock, Crown, ExternalLink, Layers, Lock, MapPin, Trophy, Users, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { EmptyLawn } from '@/components/campus/EmptyLawn'
import { EventCase } from '@/components/events/EventCase'
import { EventDetails } from '@/components/events/EventDetails'
import { EventPoster } from '@/components/events/EventPoster'
import { InterestForm } from '@/components/events/InterestForm'
import { submitWork } from '@/actions/roster'
import { eventSpan, eventWhen, formatIST } from '@/lib/utils/dateUtils'
import type { EventRow } from '@/lib/neon/types'
import { INTEREST_OPEN } from '@/lib/interest'
import type { Win } from '@/lib/leaderboard'
import type { Field, Mine } from '@/lib/rosterShared'
import { rankName, sum } from '@/lib/ranks'
import { groupTracks, trackName } from '@/lib/tracks'
import { zoneName } from '@/lib/zones'

type Event = EventRow & { categories?: { id: string; title: string; status: string } | null }

interface EventsClientProps {
  events: Event[]
  /** Event id → when its case opens */
  cases: Record<string, string>
  /** Event id → the team (or the student alone) on the list from the Zonal Representative */
  mine: Record<string, Mine>
  wins: Win[]
  /** Event id → the rank this student, or their team, took */
  myRanks: Record<string, number>
  myEmail: string
  /** Seen without logging in: no My events and no team */
  guest?: boolean
}

export function EventsClient({ events, cases, mine, wins, myRanks, myEmail, guest }: EventsClientProps) {
  const [selected, setSelected] = useState<Event | null>(null)
  const [tab, setTab] = useState<'all' | 'my'>('all')
  const myEvents = events.filter((e) => mine[e.id])
  const groups = groupTracks(events)
  const open = selected && groups.find((g) => g.tracks.some((t) => t.id === selected.id))

  // ?tab=my-events opens My events, ?eventId= opens that event
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('tab') === 'my-events' && !guest) setTab('my')
    const wanted = params.get('eventId') || params.get('event')
    if (wanted) setSelected(events.find((e) => e.id === wanted) ?? null)
  }, [events, guest])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (selected) params.set('eventId', selected.id)
    else { params.delete('eventId'); params.delete('event') }
    const search = params.toString()
    window.history.replaceState({}, '', window.location.pathname + (search ? `?${search}` : ''))
  }, [selected])

  const openTab = (next: 'all' | 'my') => {
    setTab(next)
    const params = new URLSearchParams(window.location.search)
    if (next === 'my') params.set('tab', 'my-events')
    else params.delete('tab')
    const search = params.toString()
    window.history.replaceState({}, '', window.location.pathname + (search ? `?${search}` : ''))
  }

  return (
    <>
      {!guest && <div className="mb-10 flex justify-center">
        <div className="grid w-full grid-cols-2 gap-1 rounded-full bg-white p-1 sm:w-auto" role="group" aria-label="Show">
          <button aria-pressed={tab === 'all'} onClick={() => openTab('all')} className={tabStyle(tab === 'all')}>All events</button>
          <button aria-pressed={tab === 'my'} onClick={() => openTab('my')} className={tabStyle(tab === 'my')}>
            My events{myEvents.length > 0 && ` (${myEvents.length})`}
          </button>
        </div>
      </div>}

      {tab === 'all' && (
        events.length === 0 ? (
          <EmptyLawn title="Something lovely is on its way">
            We are still hanging the lights and tuning the speakers. Events will appear here the day they open.
          </EmptyLawn>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
            {groups.map(({ title, tracks }) => {
              // Two competitions in one event open on the one this student is in
              const event = tracks.find((t) => mine[t.id]) ?? tracks[0]
              const scored = tracks.filter((t) => t.rank_points?.length > 0)
              return (
              <li key={tracks[0].id}>
                <button onClick={() => setSelected(event)} className="poster-card poster-pinned">
                  <EventPoster title={title} category={event.categories?.title} banner={event.banner_url}>
                    {mine[event.id] && <span className="badge-approved">You are in</span>}
                  </EventPoster>
                  <span className="grid gap-1.5 px-1 pb-1 pt-3 text-[.82rem] font-semibold leading-snug sm:text-[.95rem]">
                    {event.banner_url && <span className="font-display text-xl font-normal leading-tight sm:text-2xl">{title}</span>}
                    {event.event_date && <Fact icon={Clock}>{eventWhen(event.event_date, event.start_time).replace(/ ([ap]m)$/, ' $1')}</Fact>}
                    <Fact icon={Users}>{entryText(event)}</Fact>
                    {tracks.length > 1 && <Fact icon={Layers}>{tracks.map((t) => trackName(t.title)).join(' and ')}</Fact>}
                    {scored.length > 0 && <Fact icon={Trophy}>{sum(scored[0].rank_points)} points{scored.length < tracks.length && ` (${trackName(scored[0].title)})`}</Fact>}
                  </span>
                </button>
              </li>
              )
            })}
          </ul>
        )
      )}

      {tab === 'my' && (
        myEvents.length === 0 ? (
          <EmptyLawn title="Nothing on your card yet" action={<button onClick={() => openTab('all')} className="nova-btn-primary">See all events</button>}>
            Your Zonal Representative sends the names for each event. Once you are on a list, your event and your team show up here.
          </EmptyLawn>
        ) : (
          <div className="grid gap-6">
            {myEvents.map((event) => {
              const won = wins.find((w) => w.eventId === event.id && w.rank === myRanks[event.id])
              return (
                <article key={event.id} className="slab p-5 sm:p-7">
                  <h2 className="font-display text-3xl leading-tight">{event.title}</h2>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-nova-text-dim">
                    {event.event_date && <Fact icon={Clock}>{eventSpan(event)}</Fact>}
                    {event.venue && <Fact icon={MapPin}>{event.venue}</Fact>}
                  </div>
                  {won && (
                    <p className="mt-4 rounded-md bg-amber-100 px-4 py-3 font-semibold text-amber-900">
                      {rankName(won.rank)}! That is {won.points} points for {zoneName(won.zone)}. <Link href={`/leaderboard#event-${event.id}`} className="underline underline-offset-4">See the leaderboard</Link>
                    </p>
                  )}
                  {event.group_join_link && (
                    <a href={event.group_join_link} target="_blank" rel="noreferrer" className="nova-btn-quiet mt-4"><ExternalLink size={16} aria-hidden="true" /> Join the group chat</a>
                  )}
                  {cases[event.id] && <div className="mt-5"><EventCase eventId={event.id} opensAt={cases[event.id]} /></div>}
                  <div className="mt-6 flex flex-col gap-6 border-t border-nova-ink/10 pt-5">
                    <Team mine={mine[event.id]} team={event.participation_type === 'team'} myEmail={myEmail} />
                    <Submissions mine={mine[event.id]} />
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} size="xl" title={open?.title ?? selected?.title}>
        {selected && open && open.tracks.length > 1 && (
          <div className="mb-6">
            <div className="grid gap-1 rounded-md bg-nova-bg p-1 sm:grid-cols-2" role="group" aria-label="Competition">
              {open.tracks.map((t) => (
                <button key={t.id} aria-pressed={t.id === selected.id} onClick={() => setSelected(t)}
                  className={`min-h-[44px] rounded px-4 py-2 font-bold transition-colors ${t.id === selected.id ? 'bg-nova-primary text-white' : 'hover:text-nova-primary'}`}>
                  {t.title}{mine[t.id] && ' (you are in)'}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-nova-text-dim">Two separate competitions with the same rules. Each has its own case, teams and winners, so tell your ZR which one your team is for.</p>
          </div>
        )}
        {selected && <Details key={selected.id} event={selected} opensAt={cases[selected.id]} mine={mine[selected.id]} wins={wins} myEmail={myEmail} guest={guest} />}
      </Modal>
    </>
  )
}

function Details({ event, opensAt, mine, wins, myEmail, guest }: { event: Event; opensAt?: string; mine?: Mine; wins: Win[]; myEmail: string; guest?: boolean }) {
  const [late, setLate] = useState(false)
  useEffect(() => setLate(!!event.deadline && Date.now() > new Date(event.deadline).getTime()), [event.deadline])
  return (
    <div className="flex flex-col gap-6">
      {event.banner_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/files/event-banners/${event.banner_url}`} alt="" className="max-h-72 w-full rounded-md object-cover" />
      )}
      <div className={event.banner_url ? '' : 'grid gap-6 sm:grid-cols-[190px_minmax(0,1fr)]'}>
        {!event.banner_url && <div className="hidden sm:block"><EventPoster title={event.title} category={event.categories?.title} decorative /></div>}
        <dl className="grid content-start gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {event.event_date && <Detail label="When">{eventSpan(event)}</Detail>}
          {event.venue && <Detail label="Where">{event.venue}</Detail>}
          <Detail label="Entry">{entryText(event)}</Detail>
          {event.deadline && !event.open_entry && <Detail label="Names from your ZR by">{formatIST(event.deadline, 'PPp')}</Detail>}
          {event.organizer_name && <Detail label="Organiser">{event.organizer_name}</Detail>}
          {event.organizer_contact && <Detail label="Contact">{event.organizer_contact}</Detail>}
        </dl>
      </div>

      {opensAt && <EventCase eventId={event.id} opensAt={opensAt} />}

      {event.description && <p className="whitespace-pre-line leading-relaxed">{event.description}</p>}

      {event.rank_points?.length > 0 && (
        <section aria-label="Points for your zone" className="rounded-md bg-nova-bg p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-display text-2xl">Points for your zone</h3>
            <Link href={`/leaderboard#event-${event.id}`} className="font-bold text-nova-primary hover:underline">See the leaderboard</Link>
          </div>
          <ol className="mt-2 divide-y divide-nova-ink/10">
            {event.rank_points.map((points, i) => {
              const win = wins.find((w) => w.eventId === event.id && w.rank === i + 1)
              return (
                <li key={i} className="flex items-baseline justify-between gap-4 py-2.5">
                  <span className="min-w-0 break-words">
                    <span className="font-semibold">{rankName(i + 1)}</span>
                    {win && <span className="block text-sm text-nova-text-dim">{win.name}, {zoneName(win.zone)}</span>}
                  </span>
                  <strong className="shrink-0 text-nova-primary">{points}</strong>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <EventDetails eventId={event.id} guest={guest} />

      {(event.rulebook_url || event.group_join_link) && <div className="flex flex-wrap gap-3">
        {event.rulebook_url && <a href={event.rulebook_url} target="_blank" rel="noreferrer" className="nova-btn-quiet"><BookOpen size={16} aria-hidden="true" /> Rulebook</a>}
        {event.group_join_link && <a href={event.group_join_link} target="_blank" rel="noreferrer" className="nova-btn-quiet"><ExternalLink size={16} aria-hidden="true" /> Group chat</a>}
      </div>}

      <div className="flex flex-col gap-6 border-t border-nova-ink/10 pt-6">
        {!event.open_entry && !mine && !late && (INTEREST_OPEN
          ? <InterestForm eventId={event.id} title={event.title} email={myEmail} />
          : <p className="rounded-md bg-nova-bg px-4 py-3 text-center font-bold">The interest form is closed. Want to take part? Talk to your Zonal Representative.</p>)}
        {event.open_entry ? (
          <p className="rounded-md bg-nova-bg px-4 py-3 text-center font-bold">No registration needed. Just join on the day.</p>
        ) : mine ? (
          <>
            <Team mine={mine} team={event.participation_type === 'team'} myEmail={myEmail} />
            <Submissions mine={mine} />
          </>
        ) : guest ? (
          <p className="rounded-md bg-nova-bg px-4 py-3 text-center">
            <strong className="block">Your Zonal Representative signs your zone up.</strong>
            <Link href="/login" className="font-bold text-nova-primary underline underline-offset-4">Log in</Link> to see your team and where to hand in your work.
          </p>
        ) : (
          <p className="rounded-md bg-nova-bg px-4 py-3 text-center">
            <strong className="block">Your Zonal Representative signs your zone up.</strong>
            {late ? 'Want to take part? Tell your ZR. ' : INTEREST_OPEN ? 'Want to take part? Express your interest above. ' : ''}Once you are on the list, your {event.participation_type === 'team' ? 'team' : 'place'} shows up here.
          </p>
        )}
      </div>
    </div>
  )
}

/** The team from the list, and where it stands. Changes go through the ZR. */
function Team({ mine, team, myEmail }: { mine: Mine; team: boolean; myEmail: string }) {
  const { entry } = mine
  return (
    <section aria-label={team ? 'Your team' : 'Your place'}>
      <p className="rounded-md bg-green-100 px-4 py-3 font-bold text-green-900">
        You are in{team ? `, with ${entry.name}` : ''}, for {zoneName(entry.zone)}.
        {entry.round > 1 && <span className="ml-1 badge-approved">Shortlisted: round {entry.round}</span>}
      </p>
      {team && (
        <ul className="mt-3 grid gap-1.5">
          {entry.members.map((m) => (
            <li key={m.id} className="flex items-center gap-2">
              {m.leader ? <Crown size={15} className="text-amber-600" aria-label="Leader" /> : <span className="w-[15px]" />}
              <span className="font-semibold">{m.full_name}</span>
              {m.email === myEmail && <span className="text-sm text-nova-text-dim">(you)</span>}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-sm text-nova-text-dim">Something wrong here? Ask your Zonal Representative to tell the organisers.</p>
    </section>
  )
}

/** Each thing the event heads ask for, with its form while it is open. */
function Submissions({ mine }: { mine: Mine }) {
  if (!mine.slots.length) return null
  return (
    <section aria-label="Hand in" className="flex flex-col gap-4">
      <h3 className="font-display text-2xl">Hand in</h3>
      {mine.slots.map((slot) => <SlotForm key={slot.id} slot={slot} />)}
    </section>
  )
}

function SlotForm({ slot }: { slot: Mine['slots'][number] }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [now, setNow] = useState(() => Date.now())
  const [answers, setAnswers] = useState<Record<string, string>>(() => ({ ...(slot.submission?.answers ?? {}) }))
  const [message, setMessage] = useState<{ error?: string; done?: string }>({})
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  const state = now < new Date(slot.opens_at).getTime() ? 'soon' : now > new Date(slot.closes_at).getTime() ? 'closed' : 'open'
  const sub = slot.submission

  const save = () => {
    if (!confirm('Hand this in now? You can hand it in only once. After this nobody in your team can change it.')) return
    setMessage({})
    start(async () => {
      const answer = await submitWork(slot.id, answers).catch(() => ({ error: 'The internet connection broke. Try again' }))
      setMessage(answer)
      if (!answer.error) router.refresh()
    })
  }

  return (
    <div className="rounded-md border border-nova-ink/15 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-lg font-bold">{slot.title}</h4>
        {sub ? <span className="badge-approved">Handed in</span> : state === 'closed' ? <span className="badge-rejected">Not handed in</span> : null}
      </div>
      <p className="text-sm text-nova-text-dim">
        {state === 'soon' ? `Opens ${formatIST(slot.opens_at, 'PPp')}. ` : ''}
        {state === 'closed' ? `Closed ${formatIST(slot.closes_at, 'PPp')}.` : `Closes ${formatIST(slot.closes_at, 'PPp')}.`}
        {sub && ` Handed in by ${sub.submitted_by}, ${formatIST(sub.submitted_at, 'PPp')}. It is locked now.`}
      </p>
      {slot.instructions && <p className="mt-2 whitespace-pre-line text-sm">{slot.instructions}</p>}

      {state === 'open' && !sub ? (
        <form className="mt-3 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save() }}>
          {slot.fields.map((f) => <FieldInput key={f.key} field={f} value={answers[f.key] ?? ''} onChange={(v) => setAnswers({ ...answers, [f.key]: v })} />)}
          {message.error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{message.error}</p>}
          <p className="text-sm font-semibold text-nova-warning">You can hand this in only once. Check every answer first: after that nobody in your team can change it.</p>
          <div><Button type="submit" loading={busy}>Hand in</Button></div>
        </form>
      ) : sub ? (
        <dl className="mt-3 grid gap-2 text-sm">
          {slot.fields.map((f) => sub.answers[f.key] ? (
            <div key={f.key}>
              <dt className="text-nova-text-dim">{f.label}</dt>
              <dd className="break-words font-semibold">{f.type === 'link' || f.type === 'github' ? <a href={sub.answers[f.key]} target="_blank" rel="noreferrer" className="text-nova-primary underline">{sub.answers[f.key]}</a> : <span className="whitespace-pre-line">{sub.answers[f.key]}</span>}</dd>
            </div>
          ) : null)}
          {message.done && <p role="status" className="rounded-md bg-green-100 p-3 font-semibold text-green-900">{message.done}. It is locked now.</p>}
          <div className="mt-1"><Button type="button" disabled icon={<Lock size={15} />}>Handed in · locked</Button></div>
        </dl>
      ) : null}
    </div>
  )
}

function FieldInput({ field, value, onChange }: { field: Field; value: string; onChange: (value: string) => void }) {
  const id = `field-${field.key}`
  const hint = [field.help, field.private ? 'Only the organisers see this, not the judges.' : ''].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{field.label}{field.required && <span className="ml-1 text-nova-accent">*</span>}</label>
      {field.type === 'long'
        ? <textarea id={id} className="nova-input min-h-[110px]" value={value} onChange={(e) => onChange(e.target.value)} maxLength={3000} required={field.required} />
        : <input id={id} className="nova-input" value={value} onChange={(e) => onChange(e.target.value)} required={field.required}
            type={field.type === 'link' || field.type === 'github' ? 'url' : 'text'} inputMode={field.type === 'number' ? 'decimal' : undefined}
            placeholder={field.type === 'github' ? 'https://github.com/you/project' : field.type === 'link' ? 'https://' : undefined} maxLength={field.type === 'text' ? 300 : 500} />}
      {hint && <p className="text-sm text-nova-text-dim">{hint}</p>}
    </div>
  )
}

const tabStyle = (on: boolean) => `min-h-[44px] whitespace-nowrap rounded-full px-6 font-bold transition-all ${on ? 'bg-nova-primary text-white' : 'hover:text-nova-primary'}`

function entryText(event: Pick<EventRow, 'participation_type' | 'team_size_min' | 'team_size_max' | 'open_entry'>) {
  if (event.open_entry) return 'Open to all'
  if (event.participation_type !== 'team') return 'Individual'
  if (!event.team_size_max) return 'Team'
  return event.team_size_min && event.team_size_min !== event.team_size_max
    ? `Team of ${event.team_size_min} to ${event.team_size_max}`
    : `Team of ${event.team_size_max}`
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return <span className="inline-flex items-start gap-1.5"><Icon size={15} className="mt-[.18em] shrink-0 text-nova-primary" aria-hidden="true" />{children}</span>
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-nova-muted">{label}</dt>
      <dd className="break-words text-base font-semibold">{children}</dd>
    </div>
  )
}
