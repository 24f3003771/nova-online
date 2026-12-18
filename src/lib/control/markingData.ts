import 'server-only'
import { loadEntrants, type Entrant } from '@/lib/entrants'
import { createAdminClient } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import type { Criterion, Entry, JudgeMarks } from './marking'

export type Round = { id: string; status: 'open' | 'locked' | 'approved'; criteria: Criterion[]; version: number; updated_by: string | null; updated_at: string }
export type Marking = { round: Round | null; entries: Entry[]; judges: JudgeMarks[] }

/** Everything about the marking of one event. Check canSeeMarks() first. */
export async function loadMarking(eventId: string): Promise<Marking> {
  const db = sql()
  const [rounds, entries, judges, marks] = await db.transaction([
    db`select id, status, criteria, version, updated_by, updated_at from public.judging_rounds where event_id = ${eventId}`,
    db`select id, number, name, members from public.judging_entries where event_id = ${eventId} order by number`,
    db`select j.id, j.full_name, l.submitted_at from public.judges j left join public.judge_links l on l.judge_id = j.id
      where j.event_id = ${eventId} and j.status = 'confirmed' and j.deleted_at is null order by j.full_name, j.id`,
    db`select m.judge_id, m.entry_id, m.marks, m.knows, m.complete from public.judge_marks m join public.judging_entries e on e.id = m.entry_id where e.event_id = ${eventId}`,
  ], { isolationLevel: 'RepeatableRead', readOnly: true }) as Record<string, any>[][]
  return {
    round: (rounds[0] as Round | undefined) ?? null,
    entries: entries as Entry[],
    judges: judges.map((j) => ({
      judgeId: j.id, judge: j.full_name, submitted: !!j.submitted_at,
      rows: Object.fromEntries(marks.filter((m) => m.judge_id === j.id).map((m) => [m.entry_id, { marks: m.marks, knows: m.knows, complete: m.complete }])),
    })),
  }
}

export const isToken = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)

/** What one judge sees through their link: the event, the rubric and the teams. Never other judges, zones or contact details. */
export async function loadJudge(token: string) {
  if (!isToken(token)) return null
  const db = sql()
  const [judge] = await db`select j.id, j.full_name, j.event_id, l.submitted_at, e.title, e.event_date::text, r.status, r.criteria,
      (select s.body from public.event_sections s where s.event_id = e.id and s.section = 'judging') as rubric
    from public.judge_links l join public.judges j on j.id = l.judge_id join public.events e on e.id = j.event_id left join public.judging_rounds r on r.event_id = j.event_id
    where l.token = ${token} and j.deleted_at is null and j.status = 'confirmed'`
  if (!judge) return null
  const entries = judge.status ? await db`select n.id, n.number, n.name, n.members, m.marks, coalesce(m.knows, false) as knows,
      coalesce(
        -- The latest link the team handed in, from a field the judges may see
        (select s.answers->>(f->>'key') from public.submissions s join public.submission_slots l on l.id = s.slot_id cross join lateral jsonb_array_elements(l.fields) f
          where s.entry_id = n.entry_id and f->>'type' in ('link', 'github') and not coalesce((f->>'private')::boolean, false) and s.answers->>(f->>'key') ~ '^https://'
          order by l.opens_at desc, (f->>'type') = 'link' desc limit 1),
        (select g.submission_link from public.registrations g where g.event_id = n.event_id and g.submission_link ~ '^https://' and (g.team_id = n.team_id or g.user_id = n.user_id) order by g.created_at desc limit 1)
      ) as link
    from public.judging_entries n left join public.judge_marks m on m.entry_id = n.id and m.judge_id = ${judge.id} where n.event_id = ${judge.event_id} order by n.number` : []
  return {
    name: judge.full_name as string, event: judge.title as string, date: judge.event_date as string | null, rubric: (judge.rubric ?? '') as string,
    status: judge.status as Round['status'] | null, submitted: !!judge.submitted_at, criteria: (judge.criteria ?? []) as Criterion[],
    entries: entries as (Entry & { marks: (number | null)[] | null; knows: boolean; link: string | null })[],
  }
}

export type Candidate = Entrant
/** Who can be judged: the teams of an event, or the people who registered alone. */
export async function candidates(eventId: string): Promise<{ isTeam: boolean; list: Candidate[] }> {
  const db = await createAdminClient()
  const { data: event } = await db.from('events').select('participation_type').eq('id', eventId).maybeSingle()
  const isTeam = event?.participation_type === 'team'
  return { isTeam, list: await loadEntrants(eventId, isTeam) }
}
