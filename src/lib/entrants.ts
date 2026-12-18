import 'server-only'
import { createAdminClient } from './neon/server'
import { sql } from './neon/sql'
import { zonePlaces } from './zonePlaces'

/** Someone who can win: a team or one person from a ZR list (entry), or, before the lists, a team or person who registered. */
export type Entrant = { id: string; source: 'entry' | 'team' | 'user'; name: string; batch: string | null; members: string[]; zones: string[]; zone: string }

/** Which id column of event_winners and judging_entries an entrant goes in. */
export const entrantIds = (e: Pick<Entrant, 'id' | 'source'>) => ({
  entry_id: e.source === 'entry' ? e.id : null, team_id: e.source === 'team' ? e.id : null, user_id: e.source === 'user' ? e.id : null,
})

const unique = (values: (string | null)[]) => Array.from(new Set(values.filter((value): value is string => !!value)))

export async function loadEntrants(eventId: string, isTeam: boolean): Promise<Entrant[]> {
  // The lists from the Zonal Representatives, once an event has one
  const listed = await sql()`select e.id, e.name, e.zone, coalesce(array_agg(m.full_name order by m.leader desc, m.full_name) filter (where m.id is not null), '{}') as members,
      coalesce(array_agg(distinct m.batch) filter (where m.batch <> ''), '{}') as batches
    from public.entries e left join public.entry_members m on m.entry_id = e.id where e.event_id = ${eventId} group by e.id order by e.name`.catch((error) => {
    if (error?.code === '42P01') return []
    throw error
  })
  if (listed.length) return listed.map((e: any) => ({ id: e.id, source: 'entry' as const, name: e.name, batch: (e.batches as string[]).sort().join(' and ') || null, members: isTeam ? e.members : [], zones: [e.zone], zone: e.zone }))

  const db = await createAdminClient()
  if (!isTeam) {
    const { data, error } = await db.from('registrations').select('users(id, full_name, batch, zone)').eq('event_id', eventId)
    if (error) throw new Error(error.message)
    return (data as any[]).map(({ users: u }) => ({ id: u.id, source: 'user' as const, name: u.full_name, batch: u.batch || null, members: [], zones: unique([u.zone]), zone: u.zone || '' }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }
  const { data, error } = await db.from('teams').select('id, name, leader_id, team_members(users(id, full_name, batch, zone))').eq('event_id', eventId).eq('status', 'active')
  if (error) throw new Error(error.message)
  const places = await zonePlaces(eventId)
  // Where a zone has a fixed number of teams, the waiting list cannot win
  return (data as any[]).filter((team) => !places[team.id] || places[team.id].state === 'playing').map((team) => {
    const people: any[] = team.team_members.map((m: any) => m.users).sort((a: any, b: any) => Number(b.id === team.leader_id) - Number(a.id === team.leader_id))
    const count = (zone: string) => people.filter((p) => p.zone === zone).length
    const zones = unique(people.map((p) => p.zone))
    // Suggest the zone most of the team is from. The leader is first, so a tie goes to the leader's zone.
    const zone = zones.reduce((best, next) => (count(next) > count(best) ? next : best), zones[0] ?? '')
    return { id: team.id, source: 'team' as const, name: team.name, batch: unique(people.map((p) => p.batch)).sort().join(' and ') || null, members: people.map((p) => p.full_name), zones, zone }
  }).sort((a, b) => a.name.localeCompare(b.name))
}
