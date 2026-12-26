'use server'

import { revalidatePath } from 'next/cache'
import { canPickAnyWinner } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { entrantIds, loadEntrants, type Entrant } from '@/lib/entrants'
import { createAdminClient, getMe } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { isZone } from '@/lib/zones'

export type { Entrant }
export type WinnerPick = { rank: number; entrant: string; zone: string }
/** A win whose team or person is no longer registered keeps its name under this value. */
const KEEP = 'keep'

/**
 * Of a judged event, only the head of Judgement and the super admins pick the winners here. For the other admins they come from
 * the control room. Once the judges mark through their links, they come from there for everyone, and a second person approves them.
 */
const NEEDS_APPROVAL = 'Outside judges mark this event, so its winners come from the control room once the result is approved'
const isAdmin = async () => ((await getMe().catch(() => null))?.roleLevel ?? 0) >= 4

async function needsApproval(event: { id: string; judges_needed: number }) {
  if (event.judges_needed > 0) {
    const loaded = await loadControl()
    if ('reason' in loaded || !canPickAnyWinner(loaded.control.access)) return true
  }
  return (await sql()`select 1 from public.judging_rounds where event_id = ${event.id}`).length > 0
}

async function loadEvent(eventId: string) {
  const db = await createAdminClient()
  const [{ data: event }, { data: winners }] = await Promise.all([
    db.from('events').select('id, title, participation_type, rank_points, judges_needed, teams_per_zone').eq('id', eventId).maybeSingle(),
    db.from('event_winners').select('rank, zone, winner_name, batch, members, team_id, user_id, entry_id').eq('event_id', eventId).order('rank'),
  ])
  return { event, winners: (winners as any[]) || [], isTeam: event?.participation_type === 'team' }
}

/** Everything the "Winners" window needs: who could win, and who has been picked already. */
export async function getWinnersForm(eventId: string): Promise<{ error: string } | { entrants: Entrant[]; picks: (WinnerPick & { name: string })[] }> {
  if (!(await isAdmin())) return { error: 'Only an admin can pick winners. Demo logins cannot.' }
  try {
    const { event, winners, isTeam } = await loadEvent(eventId)
    if (!event) return { error: 'This event is gone. Reload the page.' }
    if (await needsApproval(event)) return { error: NEEDS_APPROVAL }
    const entrants = await loadEntrants(eventId, isTeam)
    return {
      entrants,
      picks: winners.map((w) => {
        const id = w.entry_id || w.team_id || w.user_id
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
    if (await needsApproval(event)) return { error: NEEDS_APPROVAL }
    const entrants = new Map((await loadEntrants(eventId, isTeam)).map((entrant) => [entrant.id, entrant]))

    const rows: any[] = []
    for (const { rank, entrant, zone } of picks) {
      if (!Number.isInteger(rank) || rank < 1 || rank > event.rank_points.length || rows.some((row) => row.rank === rank)) return { error: 'The ranks of this event have changed. Close this window and open it again.' }
      if (!isZone(zone)) return { error: 'Choose a zone for every winner' }
      const kept = entrant === KEEP && winners.find((w) => w.rank === rank)
      const found = entrants.get(entrant)
      if (kept) rows.push({ ...kept, zone })
      else if (found) rows.push({ rank, zone, winner_name: found.name, batch: found.batch, members: found.members, ...entrantIds(found) })
      else return { error: 'Someone you picked is no longer registered for this event. Close this window and open it again.' }
    }
    const ids = rows.map((row) => row.entry_id || row.team_id || row.user_id).filter(Boolean)
    if (new Set(ids).size !== ids.length) return { error: `The same ${isTeam ? 'team' : 'person'} is picked twice` }
    if (event.teams_per_zone && new Set(rows.map((row) => row.zone)).size !== rows.length) return { error: 'Only the best team of a zone counts, so a zone can win only one position here' }

    const db = sql()
    await db.transaction([
      db`delete from public.event_winners where event_id = ${eventId}`,
      ...rows.map((row) => db`insert into public.event_winners (event_id, rank, zone, winner_name, batch, members, team_id, user_id, entry_id, awarded_by)
        values (${eventId}, ${row.rank}, ${row.zone}, ${row.winner_name}, ${row.batch}, ${row.members}, ${row.team_id}, ${row.user_id}, ${row.entry_id ?? null}, ${me.id})`),
    ])
  } catch (error: any) {
    console.error('[winners]', error.message)
    return { error: 'Could not save the winners. Nothing was changed, please try again.' }
  }
  for (const path of ['/admin/events', '/leaderboard', '/dashboard', '/dashboard/events']) revalidatePath(path)
  return {}
}
