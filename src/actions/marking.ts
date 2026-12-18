'use server'

import { revalidatePath } from 'next/cache'
import { canApproveResult, canEditRubrics } from '@/lib/control/access'
import { loadControl, type Control } from '@/lib/control/data'
import { criteriaFrom, notReady, rank } from '@/lib/control/marking'
import { candidates, loadMarking, type Round } from '@/lib/control/markingData'
import { entrantIds } from '@/lib/entrants'
import { getMe } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { isZone } from '@/lib/zones'

type Outcome = { error?: string }
class Refused extends Error {}
const CHANGED = 'Someone changed this just now. Reload the page and look again'

/** Finds out who is asking and turns a refusal into words. Demo logins never get near real marks. */
async function act(allowed: (control: Control) => boolean, eventId: string, step: (control: Control, event: Control['events'][number]) => Promise<void>): Promise<Outcome> {
  try {
    const loaded = await loadControl()
    if ('reason' in loaded) return { error: 'Please log in again' }
    if (loaded.control.demo) return { error: 'Marking needs a real login. The demo has no judges or teams' }
    if (!allowed(loaded.control)) return { error: 'You are not allowed to do that' }
    const event = loaded.control.events.find((e) => e.id === eventId)
    if (!event) return { error: 'That event is gone. Reload the page' }
    await step(loaded.control, event)
  } catch (error: any) {
    if (error instanceof Refused) return { error: error.message }
    console.error('[marking]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/control', 'layout')
  return {}
}
const runs = ({ access }: Control) => canEditRubrics(access)
const approves = ({ access }: Control) => canApproveResult(access)
const places = (event: { rank_points: number[] }) => event.rank_points.length

async function roundAt(eventId: string, version: number, status: Round['status']) {
  const marking = await loadMarking(eventId)
  if (!marking.round || marking.round.version !== version || marking.round.status !== status) throw new Refused(CHANGED)
  return { ...marking, round: marking.round }
}

/** Copies the criteria and the chosen teams, and opens the judges' links for marks. */
export async function startMarking(eventId: string, chosen: string[]): Promise<Outcome> {
  return act(runs, eventId, async ({ access }) => {
    const db = sql()
    const [section] = await db`select body, status from public.event_sections where event_id = ${eventId} and section = 'judging'`
    if (section?.status !== 'ready') throw new Refused('Mark the rubric of this event ready first')
    const criteria = criteriaFrom(section.body)
    if (!criteria) throw new Refused('The table in the rubric does not add up. Each criterion needs whole marks, and the total must match')
    const [won] = await db`select 1 from public.event_winners where event_id = ${eventId}`
    if (won) throw new Refused('This event already has winners. Take them away under Events first')
    const { list } = await candidates(eventId)
    const picked = list.filter((c) => Array.isArray(chosen) && chosen.includes(c.id))
    if (!picked.length || picked.length !== new Set(chosen).size) throw new Refused('The teams have changed. Reload the page and choose again')
    const lost = picked.find((c) => !isZone(c.zone))
    if (lost) throw new Refused(`Nobody in ${lost.name} has a zone on their profile, so a win would not count anywhere. Fix that first`)
    try {
      await db.transaction([
        db`insert into public.judging_rounds (event_id, criteria, updated_by) values (${eventId}, ${JSON.stringify(criteria)}::jsonb, ${access.name})`,
        ...picked.map((c, i) => { const ids = entrantIds(c); return db`insert into public.judging_entries (event_id, number, name, members, batch, zone, team_id, user_id, entry_id)
          values (${eventId}, ${i + 1}, ${c.name}, ${c.members}, ${c.batch}, ${c.zone}, ${ids.team_id}, ${ids.user_id}, ${ids.entry_id})` }),
      ])
    } catch (error: any) {
      if (error?.code === '23505') throw new Refused('Marking has already started for this event')
      throw error
    }
  })
}

/** Starts over, as long as no judge has written anything. */
export async function cancelMarking(eventId: string, version: number): Promise<Outcome> {
  return act(runs, eventId, async () => {
    const gone = await sql()`delete from public.judging_rounds r where r.event_id = ${eventId} and r.version = ${version} and r.status = 'open'
      and not exists (select 1 from public.judge_marks m join public.judging_entries e on e.id = m.entry_id where e.event_id = r.event_id) returning id`
    if (!gone.length) throw new Refused('A judge has already started, so this cannot be undone')
  })
}

/** The private link of a judge who said yes. Made the first time somebody asks for it. */
export async function judgeLink(eventId: string, judgeId: string): Promise<Outcome & { path?: string }> {
  let path: string | undefined
  const outcome = await act(runs, eventId, async ({ judges }) => {
    const judge = judges.find((j) => j.id === judgeId && j.event_id === eventId)
    if (judge?.status !== 'confirmed') throw new Refused('Set this judge to Confirmed first')
    const [row] = await sql()`insert into public.judge_links (judge_id) values (${judgeId}) on conflict (judge_id) do update set judge_id = excluded.judge_id returning token`
    path = `/judge/${row.token}`
  })
  return { ...outcome, path }
}

/** Lets a judge change marks they have already sent. */
export async function reopenJudge(eventId: string, judgeId: string): Promise<Outcome> {
  return act(runs, eventId, async () => {
    const done = await sql()`update public.judge_links l set submitted_at = null from public.judges j, public.judging_rounds r
      where l.judge_id = ${judgeId} and j.id = l.judge_id and j.event_id = ${eventId} and r.event_id = j.event_id and r.status = 'open' returning l.judge_id`
    if (!done.length) throw new Refused('Open the marking again first')
  })
}

export async function lockResult(eventId: string, version: number): Promise<Outcome> {
  return act(runs, eventId, async ({ access }, event) => {
    const { round, entries, judges } = await roundAt(eventId, version, 'open')
    const problem = notReady(rank(round.criteria, entries, judges), judges, places(event))
    if (problem) throw new Refused(problem)
    const done = await sql()`update public.judging_rounds r set status = 'locked', updated_by = ${access.name} where event_id = ${eventId} and version = ${version} and status = 'open'
      and not exists (select 1 from public.judges j left join public.judge_links l on l.judge_id = j.id where j.event_id = r.event_id and j.status = 'confirmed' and j.deleted_at is null and l.submitted_at is null) returning id`
    if (!done.length) throw new Refused(CHANGED)
  })
}

export async function unlockResult(eventId: string, version: number): Promise<Outcome> {
  return act(runs, eventId, async ({ access }) => {
    const done = await sql()`update public.judging_rounds set status = 'open', updated_by = ${access.name} where event_id = ${eventId} and version = ${version} and status = 'locked' returning id`
    if (!done.length) throw new Refused(CHANGED)
  })
}

const showResult = () => { for (const path of ['/admin/events', '/leaderboard', '/dashboard', '/dashboard/events']) revalidatePath(path) }

/** The second pair of eyes. Writes the winners, and with them the points on the leaderboard, in the same step. */
export async function approveResult(eventId: string, version: number): Promise<Outcome> {
  return act(approves, eventId, async ({ access }, event) => {
    const { round, entries, judges } = await roundAt(eventId, version, 'locked')
    const ranked = rank(round.criteria, entries, judges)
    const problem = notReady(ranked, judges, places(event))
    if (problem) throw new Refused(problem)
    const top = ranked.slice(0, places(event)).map((r) => ({ entry: r.entry.id, rank: r.place }))
    const me = await getMe()
    const done = await sql()`with approved as (
        update public.judging_rounds set status = 'approved', updated_by = ${access.name} where event_id = ${eventId} and version = ${version} and status = 'locked' returning event_id
      ), won as (
        insert into public.event_winners (event_id, rank, zone, winner_name, batch, members, team_id, user_id, entry_id, awarded_by)
        select e.event_id, x.rank, e.zone, e.name, e.batch, e.members, e.team_id, e.user_id, e.entry_id, ${me?.id ?? null}::uuid
        from approved join public.judging_entries e on e.event_id = approved.event_id join jsonb_to_recordset(${JSON.stringify(top)}::jsonb) as x(entry uuid, rank int) on x.entry = e.id
      ) select event_id from approved`
    if (!done.length) throw new Refused(CHANGED)
    showResult()
  })
}

/** Takes an approved result off the leaderboard again. */
export async function withdrawResult(eventId: string, version: number): Promise<Outcome> {
  return act(approves, eventId, async ({ access }) => {
    const done = await sql()`with back as (
        update public.judging_rounds set status = 'locked', updated_by = ${access.name} where event_id = ${eventId} and version = ${version} and status = 'approved' returning event_id
      ), gone as (delete from public.event_winners w using back where w.event_id = back.event_id) select event_id from back`
    if (!done.length) throw new Refused(CHANGED)
    showResult()
  })
}
