'use client'

import { useState, useTransition, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { eventSpan, eventWhen, formatIST } from '@/lib/utils/dateUtils'
import { toZonedTime } from 'date-fns-tz'
import {
  MapPin, Clock, Users, ExternalLink, BookOpen, Check, Plus, LogIn, LogOut, ChevronUp, ChevronDown,
  Crown, Copy, UserMinus, Lock, Unlock, Trophy, type LucideIcon,
} from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { EmptyLawn } from '@/components/campus/EmptyLawn'
import { EventPoster } from '@/components/events/EventPoster'
import { createClient } from '@/lib/neon/client'
import { 
  createJoinRequest, withdrawFromEvent, checkWithdrawalWouldDissolve, respondToJoinRequest, cancelTeamJoinRequest
} from '@/actions/teamRequests'
import type { EventRow } from '@/lib/neon/types'
import type { Win } from '@/lib/leaderboard'
import type { ZonePlace } from '@/lib/zonePlaces'
import { rankName, sum } from '@/lib/ranks'
import { zoneName } from '@/lib/zones'

interface EventsClientProps {
  events: (EventRow & { categories?: { id: string; title: string; status: string } | null })[]
  registeredEventIds: string[]
  registeredTeamIds: Record<string, string>
  requestStatusByTeam: Record<string, string>
  requestStatusByEvent: Record<string, { status: string; teamId: string }>
  registrations: any[]
  wins: Win[]
  /** Event id → the rank this student, or their team, took */
  myRanks: Record<string, number>
  /** Team id → its place, in events that take a fixed number of teams from each zone */
  places: Record<string, ZonePlace>
  myZone: string
  userId: string
}

const TZ = 'Asia/Kolkata'

function isDeadlinePassed(deadline: string | null): boolean {
  if (!deadline) return false
  const now = toZonedTime(new Date(), TZ)
  const target = toZonedTime(new Date(deadline), TZ)
  return target < now
}

// ── Main EventsClient ─────────────────────────────────────────────────────────
export function EventsClient({
  events, registeredEventIds,
  requestStatusByTeam, requestStatusByEvent, registrations, wins, myRanks, places, myZone, userId
}: EventsClientProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [selectedEvent, setSelectedEvent] = useState<(typeof events)[0] | null>(null)
  const [teamModal, setTeamModal] = useState<'create' | 'browse' | null>(null)
  const [teamName, setTeamName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [submissionLink, setSubmissionLink] = useState('')
  const [browseTeams, setBrowseTeams] = useState<any[]>([])
  const [loadingTeams, setLoadingTeams] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [registeredIds, setRegisteredIds] = useState(new Set(registeredEventIds))
  const [withdrawConfirm, setWithdrawConfirm] = useState<{ eventId: string; wouldDissolve: boolean } | null>(null)
  const [consentChecked, setConsentChecked] = useState(false)

  // Merged My Events state and transition functions
  const [activeTab, setActiveTab] = useState<'all' | 'my'>('all')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [showLeaderPanel, setShowLeaderPanel] = useState<string | null>(null)
  const [leaderRequests, setLeaderRequests] = useState<any[]>([])
  const [loadingRequests, setLoadingRequests] = useState(false)
  const [requestConfirm, setRequestConfirm] = useState<{ id: string; action: 'accepted' | 'rejected'; name: string } | null>(null)

  // On a phone the team form opens below the fold of the dialog
  useEffect(() => {
    if (teamModal) document.getElementById('team-form')?.scrollIntoView({ block: 'start' })
  }, [teamModal])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('tab') === 'my-events') {
        setActiveTab('my')
      }
    }
  }, [])

  // Auto-select event from URL query parameter (e.g. ?eventId=xxx or ?event=xxx)
  useEffect(() => {
    if (typeof window !== 'undefined' && events.length > 0) {
      const params = new URLSearchParams(window.location.search)
      const urlEventId = params.get('eventId') || params.get('event')
      if (urlEventId) {
        const found = events.find(e => e.id === urlEventId)
        if (found) {
          setSelectedEvent(found)
        }
      }
    }
  }, [events])

  // Synchronize URL query parameters with selectedEvent state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (selectedEvent) {
        if (params.get('eventId') !== selectedEvent.id) {
          params.set('eventId', selectedEvent.id)
          window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`)
        }
      } else {
        if (params.has('eventId') || params.has('event')) {
          params.delete('eventId')
          params.delete('event')
          const newSearch = params.toString()
          const newPath = window.location.pathname + (newSearch ? `?${newSearch}` : '')
          window.history.replaceState({}, '', newPath)
        }
      }
    }
  }, [selectedEvent])

  const loadLeaderRequests = async (teamId: string) => {
    setLoadingRequests(true)
    const db = createClient()
    const { data } = await db
      .from('team_join_requests').select('*, users(full_name, email)').eq('team_id', teamId).eq('status', 'pending')
    setLeaderRequests(data || [])
    setLoadingRequests(false)
  }

  const handleRespondRequest = (requestId: string, action: 'accepted' | 'rejected') => {
    startTransition(async () => {
      try {
        const { error } = await respondToJoinRequest(requestId, action)
        if (error) { alert(error); return }
        setLeaderRequests(prev => prev.filter(r => r.id !== requestId))
        setRequestConfirm(null)
        router.refresh()
      } catch (err: any) { alert(err.message) }
    })
  }

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  const toggleTeamOpen = (teamId: string, current: boolean) => {
    startTransition(async () => {
      const db = createClient() as any
      await db.from('teams').update({ is_open: !current }).eq('id', teamId)
      router.refresh()
    })
  }

  const removeMember = (teamId: string, memberId: string, eventId: string) => {
    startTransition(async () => {
      const db = createClient() as any
      await db.from('team_members').delete().eq('team_id', teamId).eq('user_id', memberId)
      await db.from('registrations').delete().eq('user_id', memberId).eq('event_id', eventId)
      router.refresh()
    })
  }

  const handleRegisterIndividual = (eventId: string, isSubmissionBased: boolean) => {
    if (isSubmissionBased && !submissionLink.trim()) {
      setActionError('Submission link is required for this event')
      return
    }
    setActionError(null)
    startTransition(async () => {
      const db = createClient() as any
      const { error } = await db.from('registrations').insert({ 
        user_id: userId, 
        event_id: eventId,
        submission_link: isSubmissionBased ? submissionLink.trim() : null
      })
      if (error) { setActionError(error.message); return }
      setRegisteredIds(prev => new Set(Array.from(prev).concat(eventId)))
      setSelectedEvent(null)
      setSubmissionLink('')
      router.refresh()
    })
  }

  const handleCreateTeam = (eventId: string, isSubmissionBased: boolean) => {
    if (!teamName.trim()) { setActionError('Team name is required'); return }
    if (isSubmissionBased && !submissionLink.trim()) { setActionError('Submission link is required for this event'); return }
    setActionError(null)
    startTransition(async () => {
      const db = createClient() as any
      const { data: team, error: teamErr } = await db
        .from('teams').insert({ event_id: eventId, name: teamName.trim(), leader_id: userId }).select().single()
      if (teamErr || !team) { setActionError(teamErr?.message || 'Team creation failed'); return }
      const { error: memberErr } = await db.from('team_members').insert({ team_id: team.id, user_id: userId })
      if (memberErr) { await db.from('teams').delete().eq('id', team.id); setActionError(memberErr.message); return }
      const { error: regErr } = await db.from('registrations').insert({ 
        user_id: userId, 
        event_id: eventId, 
        team_id: team.id,
        submission_link: isSubmissionBased ? submissionLink.trim() : null
      })
      if (regErr) { setActionError(regErr.message); return }
      setRegisteredIds(prev => new Set(Array.from(prev).concat(eventId)))
      setTeamModal(null); setSelectedEvent(null); setTeamName(''); setSubmissionLink('')
      router.refresh()
    })
  }

  const handleJoinByCode = (eventId: string) => {
    if (!joinCode.trim()) { setActionError('Enter a join code'); return }
    setActionError(null)
    startTransition(async () => {
      const db = createClient() as any
      const { data: team, error: teamErr } = await db
        .from('teams').select('*, events(team_size_max)').eq('event_id', eventId).eq('join_code', joinCode.toUpperCase().trim()).eq('is_open', true).single()
      if (teamErr || !team) { setActionError('Invalid or closed team code'); return }

      if (team.events?.team_size_max) {
        const { count, error: countErr } = await db.from('team_members').select('*', { count: 'exact', head: true }).eq('team_id', team.id)
        if (countErr) { setActionError('Failed to verify team size'); return }
        if (count >= team.events.team_size_max) { setActionError('This team is already full'); return }
      }

      const { error: memberErr } = await db.from('team_members').insert({ team_id: team.id, user_id: userId })
      if (memberErr) { setActionError(memberErr.code === 'P0001' ? memberErr.message : 'Failed to join team'); return }
      
      const { error: regErr } = await db.from('registrations').insert({ user_id: userId, event_id: eventId, team_id: team.id })
      if (regErr && !regErr.message.includes('duplicate')) { setActionError(regErr.message); return }
      setRegisteredIds(prev => new Set(Array.from(prev).concat(eventId)))
      setTeamModal(null); setSelectedEvent(null); setJoinCode('')
      router.refresh()
    })
  }

  const handleRequestJoin = (teamId: string) => {
    setActionError(null)
    startTransition(async () => {
      try {
        const { error } = await createJoinRequest(teamId)
        if (error) { setActionError(error); return }
        router.refresh()
      } catch (err: any) { setActionError(err.message) }
    })
  }

  const loadBrowseTeams = async (eventId: string) => {
    setLoadingTeams(true)
    const db = createClient()
    const { data } = await db
      .from('teams').select('*, team_members(count), users!leader_id(full_name)')
      .eq('event_id', eventId).eq('is_open', true).eq('status', 'active')
    setBrowseTeams(data || [])
    setLoadingTeams(false)
  }

  const handleCancelRequest = (eventId: string) => {
    setActionError(null)
    startTransition(async () => {
      try {
        await cancelTeamJoinRequest(eventId)
        router.refresh()
      } catch (err: any) { setActionError(err.message) }
    })
  }

  const handleWithdrawClick = async (eventId: string) => {
    startTransition(async () => {
      const wouldDissolve = await checkWithdrawalWouldDissolve(eventId, userId)
      setWithdrawConfirm({ eventId, wouldDissolve })
    })
  }

  const confirmWithdraw = () => {
    if (!withdrawConfirm) return
    startTransition(async () => {
      try {
        await withdrawFromEvent(withdrawConfirm.eventId)
        setRegisteredIds(prev => { const s = new Set(Array.from(prev)); s.delete(withdrawConfirm.eventId); return s })
        setWithdrawConfirm(null)
        setSelectedEvent(null)
        router.refresh()
      } catch (err: any) { setActionError(err.message) }
    })
  }

  const openTab = (tab: 'all' | 'my') => {
    setActiveTab(tab)
    window.history.replaceState({}, '', tab === 'my' ? '/dashboard/events?tab=my-events' : '/dashboard/events')
  }
  const closeEvent = () => { setSelectedEvent(null); setTeamModal(null); setSubmissionLink(''); setActionError(null); setConsentChecked(false) }

  return (
    <>
      <div className="mb-10 flex justify-center">
        <div className="grid w-full grid-cols-2 gap-1 rounded-full bg-white p-1 sm:w-auto" role="group" aria-label="Show">
          <button aria-pressed={activeTab === 'all'} onClick={() => openTab('all')} className={tabStyle(activeTab === 'all')}>All events</button>
          <button aria-pressed={activeTab === 'my'} onClick={() => openTab('my')} className={tabStyle(activeTab === 'my')}>
            My events{registrations.length > 0 && ` (${registrations.length})`}
          </button>
        </div>
      </div>

      {activeTab === 'all' && (
        events.length === 0 ? (
          <EmptyLawn title="Something lovely is on its way">
            We are still hanging the lights and tuning the speakers. Events will appear here the day they open.
          </EmptyLawn>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-3">
            {events.map(event => {
              const status = registeredIds.has(event.id) ? 'in' : requestStatusByEvent[event.id]?.status === 'pending' ? 'waiting' : !event.open_entry && isDeadlinePassed(event.deadline) ? 'closed' : null
              return (
                <li key={event.id}>
                  <button onClick={() => { setSelectedEvent(event); setActionError(null) }} className="poster-card poster-pinned" data-closed={status === 'closed' || undefined}>
                    <EventPoster title={event.title} category={event.categories?.title} banner={event.banner_url}>
                      {status === 'in' && <span className="badge-approved">You are in</span>}
                      {status === 'waiting' && <span className="badge-pending">Request sent</span>}
                      {status === 'closed' && <span className="badge-rejected">Closed</span>}
                    </EventPoster>
                    <span className="grid gap-1.5 px-1 pb-1 pt-3 text-[.82rem] font-semibold leading-snug sm:text-[.95rem]">
                      {event.banner_url && <span className="font-display text-xl font-normal leading-tight sm:text-2xl">{event.title}</span>}
                      {event.event_date && <Fact icon={Clock}>{eventWhen(event.event_date, event.start_time).replace(/ ([ap]m)$/, '\u00a0$1')}</Fact>}
                      <Fact icon={Users}>{entry(event)}</Fact>
                      {event.rank_points?.length > 0 && <Fact icon={Trophy}>{sum(event.rank_points)} points</Fact>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )
      )}

      {activeTab === 'my' && (
        registrations.length === 0 ? (
          <EmptyLawn title="Nothing on your card yet" action={<button onClick={() => openTab('all')} className="nova-btn-primary">See all events</button>}>
            Pick something that makes you smile, or bring your friends and join as a team.
          </EmptyLawn>
        ) : (
          <div className="grid gap-6">{registrations.map(renderRegistration)}</div>
        )
      )}

      <Modal open={!!selectedEvent} onClose={closeEvent} size="lg" title={selectedEvent?.title}>
        {selectedEvent && renderDetails(selectedEvent)}
      </Modal>

      <Modal open={!!withdrawConfirm} onClose={() => setWithdrawConfirm(null)} size="sm" title="Withdraw from event">
        {withdrawConfirm && (
          <div className="flex flex-col gap-5">
            <p>
              {withdrawConfirm.wouldDissolve
                ? 'You are the last member, so leaving also removes your team. This cannot be undone.'
                : 'Your registration will be removed. This cannot be undone.'}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" fullWidth onClick={() => setWithdrawConfirm(null)}>Keep it</Button>
              <Button variant="danger" fullWidth loading={isPending} onClick={confirmWithdraw}>
                {withdrawConfirm.wouldDissolve ? 'Withdraw and remove team' : 'Withdraw'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!requestConfirm} onClose={() => setRequestConfirm(null)} size="sm" title={requestConfirm?.action === 'accepted' ? 'Accept request' : 'Reject request'}>
        {requestConfirm && (
          <div className="flex flex-col gap-5">
            <p>{requestConfirm.action === 'accepted' ? 'Add' : 'Turn down'} <strong>{requestConfirm.name}</strong>? This cannot be undone.</p>
            <div className="flex gap-3">
              <Button variant="ghost" fullWidth onClick={() => setRequestConfirm(null)}>Cancel</Button>
              <Button variant={requestConfirm.action === 'accepted' ? 'success' : 'danger'} fullWidth loading={isPending} onClick={() => handleRespondRequest(requestConfirm.id, requestConfirm.action)}>
                {requestConfirm.action === 'accepted' ? 'Accept' : 'Reject'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )

  function renderRegistration(reg: any) {
    const event = reg.events
    const team = reg.teams
    const isLeader = team?.leader_id === userId
    const closed = isDeadlinePassed(event?.deadline)
    const won = wins.find(w => w.eventId === reg.event_id && w.rank === myRanks[reg.event_id])

    return (
      <article key={reg.id} className="slab p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-tight">{event?.title}</h2>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-nova-text-dim">
              {event && <When event={event} />}
              {event?.venue && <Fact icon={MapPin}>{event.venue}</Fact>}
            </div>
          </div>
          {event && !closed && (
            <Button variant="ghost" size="sm" className="text-red-700 hover:text-red-800" icon={<LogOut size={15} />} disabled={isPending} onClick={() => handleWithdrawClick(event.id)}>
              Withdraw
            </Button>
          )}
        </div>

        {won && (
          <p className="mt-4 rounded-md bg-amber-100 px-4 py-3 font-semibold text-amber-900">
            {rankName(won.rank)}! That is {won.points} points for {zoneName(won.zone)}. <Link href={`/leaderboard#event-${event.id}`} className="underline underline-offset-4">See the leaderboard</Link>
          </p>
        )}

        {(event?.group_join_link || event?.is_submission_based) && (
          <div className="mt-4 flex flex-wrap gap-3">
            {event.group_join_link && (
              <a href={event.group_join_link} target="_blank" rel="noreferrer" className="nova-btn-quiet"><ExternalLink size={16} aria-hidden="true" /> Join the group chat</a>
            )}
            {event.is_submission_based && (reg.submission_link
              ? <a href={reg.submission_link} target="_blank" rel="noreferrer" className="nova-btn-quiet"><ExternalLink size={16} aria-hidden="true" /> View your submission</a>
              : <span className="badge-pending self-center">Submission link missing</span>)}
          </div>
        )}

        {team && (
          <div className="mt-6 border-t border-nova-ink/10 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">{team.name}</h3>
                <p className="text-sm text-nova-text-dim">{isLeader ? 'You lead this team' : `Led by ${team.users?.full_name}`}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => copyCode(team.join_code)} className="nova-btn-quiet" aria-label={`Copy team code ${team.join_code}`}>
                  <span className="font-mono tracking-widest">{team.join_code}</span>
                  {copiedCode === team.join_code ? <Check size={16} className="text-nova-success" /> : <Copy size={16} />}
                </button>
                {isLeader && !closed && (
                  <Button variant="outline" loading={isPending} icon={team.is_open ? <Lock size={15} /> : <Unlock size={15} />} onClick={() => toggleTeamOpen(team.id, team.is_open)}>
                    {team.is_open ? 'Close team' : 'Open team'}
                  </Button>
                )}
              </div>
            </div>

            <ul className="mt-4 flex flex-wrap gap-2">
              {team.team_members?.map((member: any) => (
                <li key={member.user_id} className="flex min-h-[36px] items-center gap-2 rounded-full bg-nova-bg px-4 text-sm font-semibold">
                  {member.users?.full_name}
                  {member.user_id === team.leader_id && <Crown size={14} className="fill-festiveGold text-amber-700" aria-label="Team leader" />}
                  {isLeader && member.user_id !== userId && !closed && (
                    <button onClick={() => removeMember(team.id, member.user_id, event.id)} aria-label={`Remove ${member.users?.full_name}`} className="-mr-2 grid h-8 w-8 place-items-center rounded-full text-red-700 hover:bg-red-100">
                      <UserMinus size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {places[team.id] && <p className="mt-4 rounded-md bg-nova-bg px-4 py-3 text-sm font-semibold">{placeText(places[team.id], event.teams_per_zone)}</p>}
            {!team.is_open && <p className="mt-3 text-sm text-nova-muted">The team is closed, so nobody new can join.</p>}

            {isLeader && !closed && (
              <div className="mt-4">
                <Button
                  variant="ghost"
                  className="-ml-4"
                  aria-expanded={showLeaderPanel === team.id}
                  icon={showLeaderPanel === team.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  onClick={() => {
                    if (showLeaderPanel === team.id) setShowLeaderPanel(null)
                    else { setShowLeaderPanel(team.id); loadLeaderRequests(team.id) }
                  }}
                >
                  Join requests
                </Button>
                {showLeaderPanel === team.id && (
                  loadingRequests ? <p className="mt-2 text-sm text-nova-muted">Loading requests</p> :
                  leaderRequests.length === 0 ? <p className="mt-2 text-sm text-nova-muted">No one has asked to join yet.</p> : (
                    <ul className="mt-2 divide-y divide-nova-ink/10">
                      {leaderRequests.map(req => (
                        <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <span>
                            <span className="block font-semibold">{req.users?.full_name}</span>
                            <span className="block break-all text-sm text-nova-muted">{req.users?.email}</span>
                          </span>
                          <span className="flex gap-2">
                            <Button variant="success" size="sm" onClick={() => setRequestConfirm({ id: req.id, action: 'accepted', name: req.users?.full_name || 'this person' })}>Accept</Button>
                            <Button variant="danger" size="sm" onClick={() => setRequestConfirm({ id: req.id, action: 'rejected', name: req.users?.full_name || 'this person' })}>Reject</Button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </article>
    )
  }

  function renderDetails(event: (typeof events)[0]) {
    const isRegistered = registeredIds.has(event.id)
    const closed = !event.open_entry && isDeadlinePassed(event.deadline)
    const pendingRequest = requestStatusByEvent[event.id]
    const waiting = pendingRequest?.status === 'pending'
    /** Where a team comes from one zone, only the teams of your own zone are of use */
    const near = (team: any) => !places[team.id] || places[team.id].zone === myZone

    const consent = (
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" checked={consentChecked} onChange={e => setConsentChecked(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-nova-primary" />
        I have read and understood the rules of this event.
      </label>
    )
    const submission = event.is_submission_based && (
      <Input label="Link to your submission" type="url" placeholder="https://" hint="Google Drive, YouTube or any link we can open" value={submissionLink} onChange={e => setSubmissionLink(e.target.value)} required />
    )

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
          <Detail label="Entry">{entry(event)}</Detail>
          {event.deadline && !event.open_entry && <Detail label={closed ? 'Registration' : 'Register by'}>{closed ? 'Closed' : formatIST(event.deadline, 'PPp')}</Detail>}
          {event.organizer_name && <Detail label="Organiser">{event.organizer_name}</Detail>}
          {event.organizer_contact && <Detail label="Contact">{event.organizer_contact}</Detail>}
        </dl>
        </div>

        {event.description && <p className="whitespace-pre-line leading-relaxed">{event.description}</p>}

        {event.teams_per_zone && (
          <p className="rounded-md bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900">
            Everyone in your team must be from {myZone ? zoneName(myZone) : 'the same zone'}. {firstTeams(event.teams_per_zone)} of each zone {event.teams_per_zone === 1 ? 'plays' : 'play'}, and later teams go on the waiting list.
            {!myZone && <> <Link href="/profile" className="underline underline-offset-4">Choose your zone on your profile</Link> first.</>}
          </p>
        )}

        {event.rank_points?.length > 0 && (
          <section aria-label="Points for your zone" className="rounded-md bg-nova-bg p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-display text-2xl">Points for your zone</h3>
              <Link href={`/leaderboard#event-${event.id}`} className="font-bold text-nova-primary hover:underline">See the leaderboard</Link>
            </div>
            <ol className="mt-2 divide-y divide-nova-ink/10">
              {event.rank_points.map((points, i) => {
                const win = wins.find(w => w.eventId === event.id && w.rank === i + 1)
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

        {(event.rulebook_url || event.group_join_link) && (
          <div className="flex flex-wrap gap-3">
            {event.rulebook_url && <a href={event.rulebook_url} target="_blank" rel="noreferrer" className="nova-btn-quiet"><BookOpen size={16} aria-hidden="true" /> Rulebook</a>}
            {event.group_join_link && <a href={event.group_join_link} target="_blank" rel="noreferrer" className="nova-btn-quiet"><ExternalLink size={16} aria-hidden="true" /> Group chat</a>}
          </div>
        )}

        {actionError && <p role="alert" className="rounded-md bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">{actionError}</p>}

        <div className="flex flex-col gap-4 border-t border-nova-ink/10 pt-6">
          {event.open_entry && !isRegistered ? (
            <p className="rounded-md bg-nova-bg px-4 py-3 text-center font-bold">No registration needed. Just join on the day.</p>
          ) : isRegistered ? (
            <>
              <p className="rounded-md bg-green-100 px-4 py-3 text-center font-bold text-green-900">You are registered</p>
              {closed
                ? <p className="text-center text-sm text-nova-muted">The deadline has passed, so you can no longer withdraw.</p>
                : <Button variant="ghost" className="text-red-700 hover:text-red-800" icon={<LogOut size={15} />} loading={isPending} onClick={() => handleWithdrawClick(event.id)}>Withdraw</Button>}
            </>
          ) : closed ? (
            <p className="rounded-md bg-nova-bg px-4 py-3 text-center font-bold">Registration has closed</p>
          ) : event.participation_type === 'individual' ? (
            <>
              {submission}
              {consent}
              <Button size="lg" fullWidth loading={isPending} disabled={!consentChecked} onClick={() => handleRegisterIndividual(event.id, event.is_submission_based)}>Register for this event</Button>
            </>
          ) : (
            <>
              {waiting && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-100 px-4 py-3 text-amber-900">
                  <span className="font-semibold">Your request is with the team leader</span>
                  <Button variant="ghost" size="sm" className="text-red-700 hover:text-red-800" loading={isPending} onClick={() => handleCancelRequest(event.id)}>Cancel request</Button>
                </div>
              )}
              <div id="team-form" className="grid gap-3 sm:grid-cols-2">
                <Button variant={teamModal === 'create' ? 'primary' : 'outline'} icon={<Plus size={16} />} disabled={waiting} onClick={() => setTeamModal('create')}>Create a team</Button>
                <Button variant={teamModal === 'browse' ? 'primary' : 'outline'} icon={<LogIn size={16} />} onClick={() => { setTeamModal('browse'); loadBrowseTeams(event.id) }}>{waiting ? 'See teams' : 'Join a team'}</Button>
              </div>

              {teamModal === 'create' && !waiting && (
                <>
                  <Input label="Team name" value={teamName} onChange={e => setTeamName(e.target.value)} />
                  {submission}
                  {consent}
                  <Button size="lg" fullWidth loading={isPending} disabled={!consentChecked} onClick={() => handleCreateTeam(event.id, event.is_submission_based)}>Create team and register</Button>
                </>
              )}

              {teamModal === 'browse' && (
                <>
                  {!waiting && (
                    <>
                      {consent}
                      <div className="flex items-end gap-3">
                        <Input label="Team code" placeholder="A1B2C3" value={joinCode} onChange={e => setJoinCode(e.target.value.toUpperCase())} maxLength={6} />
                        <Button className="min-h-[52px] shrink-0" loading={isPending} disabled={!consentChecked} onClick={() => handleJoinByCode(event.id)}>Join</Button>
                      </div>
                    </>
                  )}
                  <div>
                    <h3 className="font-bold">Open teams</h3>
                    {loadingTeams ? <p className="mt-2 text-sm text-nova-muted">Loading teams</p> :
                      browseTeams.filter(near).length === 0 ? <p className="mt-2 text-sm text-nova-muted">No open teams yet. Create one and be first.</p> : (
                        <ul className="mt-1 max-h-60 divide-y divide-nova-ink/10 overflow-y-auto">
                          {browseTeams.filter(near).map(team => {
                            const reqStatus = requestStatusByTeam[team.id]
                            const count = team.team_members?.[0]?.count || 0
                            const isFull = event.team_size_max && count >= event.team_size_max
                            return (
                              <li key={team.id} className="flex items-center justify-between gap-3 py-3">
                                <span>
                                  <span className="block font-semibold">{team.name}</span>
                                  <span className="block text-sm text-nova-muted">Led by {team.users?.full_name}, {count} {count === 1 ? 'member' : 'members'}</span>
                                </span>
                                {isFull ? <span className="text-sm font-semibold text-nova-muted">Full</span> :
                                  reqStatus === 'pending' ? <span className="badge-pending">Request sent</span> :
                                  reqStatus === 'rejected' ? <span className="badge-rejected">Not accepted</span> :
                                  <Button variant="outline" size="sm" disabled={waiting || !consentChecked} loading={isPending} onClick={() => handleRequestJoin(team.id)}>Ask to join</Button>}
                              </li>
                            )
                          })}
                        </ul>
                      )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    )
  }
}

const tabStyle = (on: boolean) => `min-h-[44px] whitespace-nowrap rounded-full px-6 font-bold transition-all ${on ? 'bg-nova-primary text-white' : 'hover:text-nova-primary'}`

const firstTeams = (perZone: number) => (perZone === 1 ? 'The first complete team' : `The first ${perZone} complete teams`)

function placeText({ zone, state }: ZonePlace, perZone: number) {
  if (state === 'short') return `Add more members to complete your team. ${firstTeams(perZone)} of ${zoneName(zone)} ${perZone === 1 ? 'plays' : 'play'}.`
  if (state === 'waiting') return `Your team is on the waiting list, because ${zoneName(zone)} already has ${perZone === 1 ? 'a complete team' : `${perZone} complete teams`}. You move up if ${perZone === 1 ? 'it' : 'one of them'} leaves.`
  return `Your team has a place. You are playing for ${zoneName(zone)}.`
}

function entry(event: Pick<EventRow, 'participation_type' | 'team_size_min' | 'team_size_max' | 'open_entry'>) {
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

function When({ event }: { event: { event_date?: string | null; end_date?: string | null; start_time?: string | null; end_time?: string | null } }) {
  if (!event.event_date) return null
  return <Fact icon={Clock}>{eventSpan(event)}</Fact>
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-nova-muted">{label}</dt>
      <dd className="break-words text-base font-semibold">{children}</dd>
    </div>
  )
}
