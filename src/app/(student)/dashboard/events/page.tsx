import { createAdminClient, createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { EventsClient } from './EventsClient'
import type { Metadata } from 'next'
import { getLeaderboard } from '@/lib/leaderboard'
import { zonePlaces } from '@/lib/zonePlaces'
import { PageWrapper } from '@/components/layout/PageWrapper'

export const metadata: Metadata = { title: 'Events | Nova Online 2026' }

export default async function EventsPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const [
    { data: events },
    { data: registrations },
    { data: joinRequests },
    board,
    places,
    { data: me },
  ] = await Promise.all([
    // Events where the category is active (or has no category)
    db
      .from('events')
      .select('*, categories(id, title, status)')
      .eq('is_active', true)
      .order('event_date', { ascending: true })
      .order('start_time', { ascending: true }),
    // User's existing registrations (with full event and team details)
    db
      .from('registrations')
      .select(`
        *,
        events(*, categories(title)),
        teams(
          *,
          users!leader_id(id, full_name),
          team_members(*, users(id, full_name))
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    // User's pending/rejected join requests (so they know status)
    db
      .from('team_join_requests')
      .select('team_id, status, teams(event_id)')
      .eq('user_id', user.id),
    getLeaderboard().catch((error) => { console.error('[leaderboard]', error.message); return null }),
    zonePlaces().catch((error) => { console.error('[zone places]', error.message); return {} }),
    db.from('users').select('zone').eq('id', user.id).maybeSingle(),
  ])

  // Filter events — hide events whose category is inactive
  const visibleEvents = (events || []).filter(e => {
    if (!e.category_id) return true // uncategorized events are shown
    return (e as any).categories?.status === 'active'
  })

  const registeredEventIds = (registrations || []).map((r: any) => r.event_id)
  const registeredTeamIds = (registrations || []).reduce((acc: Record<string, string>, r: any) => {
    if (r.team_id) acc[r.event_id] = r.team_id
    return acc
  }, {})

  // Where this student or their team won something
  const myRanks: Record<string, number> = {}
  if (registeredEventIds.length) {
    const admin = await createAdminClient()
    const { data: winners } = await admin.from('event_winners').select('event_id, rank, team_id, user_id').in('event_id', registeredEventIds)
    for (const w of (winners as any[]) || []) {
      if (w.user_id === user.id || (w.team_id && w.team_id === registeredTeamIds[w.event_id])) myRanks[w.event_id] = w.rank
    }
  }

  // Map: teamId → request status (so we can show Pending/Rejected on teams)
  const requestStatusByTeam = (joinRequests || []).reduce((acc: Record<string, string>, r: any) => {
    acc[r.team_id] = r.status
    return acc
  }, {})
  // Map: eventId → request status (for events where user sent a request)
  const requestStatusByEvent = (joinRequests || []).reduce((acc: Record<string, { status: string; teamId: string }>, r: any) => {
    const eventId = (r.teams as any)?.event_id
    if (eventId) acc[eventId] = { status: r.status, teamId: r.team_id }
    return acc
  }, {})


  return (
    <PageWrapper title="Events" subtitle="Pick one, read the rules, sign up. Alone or with a team.">
      <EventsClient
        events={visibleEvents}
        registeredEventIds={registeredEventIds}
        registeredTeamIds={registeredTeamIds}
        requestStatusByTeam={requestStatusByTeam}
        requestStatusByEvent={requestStatusByEvent}
        registrations={registrations || []}
        wins={(board?.events || []).flatMap((event) => event.wins)}
        myRanks={myRanks}
        places={places}
        myZone={me?.zone ?? ''}
        userId={user.id}
      />
    </PageWrapper>
  )
}
