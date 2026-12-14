import 'server-only'
import { createAdminClient } from './neon/server'
import { zonePlaces } from './zonePlaces'

/** Someone who can win: a team, or one person, who registered for the event. */
export type Entrant = { id: string; name: string; batch: string | null; members: string[]; zones: string[]; zone: string }

const unique = (values: (string | null)[]) => Array.from(new Set(values.filter((value): value is string => !!value)))

export async function loadEntrants(eventId: string, isTeam: boolean): Promise<Entrant[]> {
  const db = await createAdminClient()
  if (!isTeam) {
    const { data, error } = await db.from('registrations').select('users(id, full_name, batch, zone)').eq('event_id', eventId)
    if (error) throw new Error(error.message)
    return (data as any[]).map(({ users: u }) => ({ id: u.id, name: u.full_name, batch: u.batch || null, members: [], zones: unique([u.zone]), zone: u.zone || '' }))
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
    return { id: team.id, name: team.name, batch: unique(people.map((p) => p.batch)).sort().join(' and ') || null, members: people.map((p) => p.full_name), zones, zone }
  }).sort((a, b) => a.name.localeCompare(b.name))
}
