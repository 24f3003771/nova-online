'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient, getMe } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { isZone } from '@/lib/zones'

/** Someone who can win: a team, or one person, who registered for the event. */
export type Entrant = { id: string; name: string; batch: string | null; members: string[]; zones: string[]; zone: string }
export type WinnerPick = { rank: number; entrant: string; zone: string }
/** A win whose team or person is no longer registered keeps its name under this value. */
const KEEP = 'keep'

const isAdmin = async () => ((await getMe().catch(() => null))?.roleLevel ?? 0) >= 4
const unique = (values: (string | null)[]) => Array.from(new Set(values.filter((value): value is string => !!value)))

async function loadEntrants(eventId: string, isTeam: boolean): Promise<Entrant[]> {
  const db = await createAdminClient()
  if (!isTeam) {
    const { data, error } = await db.from('registrations').select('users(id, full_name, batch, zone)').eq('event_id', eventId)
    if (error) throw new Error(error.message)
    return (data as any[]).map(({ users: u }) => ({ id: u.id, name: u.full_name, batch: u.batch || null, members: [], zones: unique([u.zone]), zone: u.zone || '' }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }
  const { data, error } = await db.from('teams').select('id, name, leader_id, team_members(users(id, full_name, batch, zone))').eq('event_id', eventId).eq('status', 'active')
  if (error) throw new Error(error.message)
  return (data as any[]).map((team) => {
    const people: any[] = team.team_members.map((m: any) => m.users).sort((a: any, b: any) => Number(b.id === team.leader_id) - Number(a.id === team.leader_id))
    const count = (zone: string) => people.filter((p) => p.zone === zone).length
    const zones = unique(people.map((p) => p.zone))
    // Suggest the zone most of the team is from. The leader is first, so a tie goes to the leader's zone.
    const zone = zones.reduce((best, next) => (count(next) > count(best) ? next : best), zones[0] ?? '')
    return { id: team.id, name: team.name, batch: unique(people.map((p) => p.batch)).sort().join(' and ') || null, members: people.map((p) => p.full_name), zones, zone }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

async function loadEvent(eventId: string) {
  const db = await createAdminClient()
  const [{ data: event }, { data: winners }] = await Promise.all([
    db.from('events').select('id, title, participation_type, rank_points').eq('id', eventId).maybeSingle(),
    db.from('event_winners').select('rank, zone, winner_name, batch, members, team_id, user_id').eq('event_id', eventId).order('rank'),
  ])
  return { event, winners: (winners as any[]) || [], isTeam: event?.participation_type === 'team' }
}

/** Everything the "Winners" window needs: who could win, and who has been picked already. */
export async function getWinnersForm(eventId: string): Promise<{ error: string } | { entrants: Entrant[]; picks: (WinnerPick & { name: string })[] }> {
  if (!(await isAdmin())) return { error: 'Only an admin can pick winners. Demo logins cannot.' }
  try {
    const { event, winners, isTeam } = await loadEvent(eventId)
    if (!event) return { error: 'This event is gone. Reload the page.' }
    const entrants = await loadEntrants(eventId, isTeam)
    return {
      entrants,
      picks: winners.map((w) => {
        const id = w.team_id || w.user_id
        return { rank: w.rank, zone: w.zone, name: w.winner_name, entrant: entrants.some((e) => e.id === id) ? id : KEEP }
      }),
    }
  } catch (error: any) {
    console.error('[winners]', error.message)
    return { error: 'Could not load the teams. Please try again.' }
  }
}

/** Replaces the winners of an event with these, all at once or not at all. */
export async function saveWinners(eventId: string, picks: WinnerPick[]): Promise<{ error?: string }> {
  if (!(await isAdmin())) return { error: 'Only an admin can pick winners. Demo logins cannot.' }
  const me = (await getMe())!
  try {
    const { event, winners, isTeam } = await loadEvent(eventId)
    if (!event) return { error: 'This event is gone. Reload the page.' }
    const entrants = new Map((await loadEntrants(eventId, isTeam)).map((entrant) => [entrant.id, entrant]))

    const rows: any[] = []
    for (const { rank, entrant, zone } of picks) {
      if (!Number.isInteger(rank) || rank < 1 || rank > event.rank_points.length || rows.some((row) => row.rank === rank)) return { error: 'The ranks of this event have changed. Close this window and open it again.' }
      if (!isZone(zone)) return { error: 'Choose a zone for every winner' }
      const kept = entrant === KEEP && winners.find((w) => w.rank === rank)
      const found = entrants.get(entrant)
      if (kept) rows.push({ ...kept, zone })
      else if (found) rows.push({ rank, zone, winner_name: found.name, batch: found.batch, members: found.members, team_id: isTeam ? found.id : null, user_id: isTeam ? null : found.id })
      else return { error: 'Someone you picked is no longer registered for this event. Close this window and open it again.' }
    }
    const ids = rows.map((row) => row.team_id || row.user_id).filter(Boolean)
    if (new Set(ids).size !== ids.length) return { error: `The same ${isTeam ? 'team' : 'person'} is picked twice` }

    const db = sql()
    await db.transaction([
      db`delete from public.event_winners where event_id = ${eventId}`,
      ...rows.map((row) => db`insert into public.event_winners (event_id, rank, zone, winner_name, batch, members, team_id, user_id, awarded_by)
        values (${eventId}, ${row.rank}, ${row.zone}, ${row.winner_name}, ${row.batch}, ${row.members}, ${row.team_id}, ${row.user_id}, ${me.id})`),
    ])
  } catch (error: any) {
    console.error('[winners]', error.message)
    return { error: 'Could not save the winners. Nothing was changed, please try again.' }
  }
  for (const path of ['/admin/events', '/leaderboard', '/dashboard', '/dashboard/events']) revalidatePath(path)
  return {}
}
