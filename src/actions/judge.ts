'use server'

import { sql } from '@/lib/neon/sql'
import { isToken } from '@/lib/control/markingData'
import type { Criterion } from '@/lib/control/marking'

export type MarkRow = { entry: string; marks: (number | null)[]; knows: boolean }

/** Keeps a judge's marks. Their link is the only key: nobody logs in. With `submit` they are sent, and cannot be changed after. */
export async function saveMarks(token: string, rows: MarkRow[], submit: boolean): Promise<{ error?: string }> {
  try {
    if (!isToken(token) || !Array.isArray(rows) || rows.length > 300) return { error: 'This link does not work' }
    const db = sql()
    const [judge] = await db`select l.submitted_at, r.status, r.criteria from public.judge_links l join public.judges j on j.id = l.judge_id
      join public.judging_rounds r on r.event_id = j.event_id where l.token = ${token} and j.deleted_at is null and j.status = 'confirmed'`
    if (!judge) return { error: 'This link does not work any more. Please ask the NOVA team' }
    if (judge.submitted_at) return { error: 'You have already sent your marks. Ask the NOVA team if something has to change' }
    if (judge.status !== 'open') return { error: 'Marking is closed for this event' }
    const criteria = judge.criteria as Criterion[]
    const clean = []
    for (const row of rows) {
      const marks = row?.marks
      if (!isToken(row?.entry) || !Array.isArray(marks) || marks.length !== criteria.length
        || marks.some((mark, i) => mark !== null && (!Number.isInteger(mark) || mark < 0 || mark > criteria[i][1]))) return { error: 'One of the marks is higher than allowed, or not a whole number' }
      const knows = row.knows === true
      clean.push({ entry: row.entry, marks, knows, complete: knows || marks.every((mark) => mark !== null) })
    }
    // Both steps look at the link again, so nothing gets in once it is sent or the result is locked.
    const open = db`select l.judge_id, j.event_id from public.judge_links l join public.judges j on j.id = l.judge_id join public.judging_rounds r on r.event_id = j.event_id
      where l.token = ${token} and l.submitted_at is null and r.status = 'open' and j.deleted_at is null and j.status = 'confirmed' for update of l for share of r`
    const [held, , sent] = await db.transaction([
      open,
      db`insert into public.judge_marks (judge_id, entry_id, marks, knows, complete)
        select l.judge_id, e.id, x.marks, x.knows, x.complete from jsonb_to_recordset(${JSON.stringify(clean)}::jsonb) as x(entry uuid, marks jsonb, knows boolean, complete boolean)
        join public.judge_links l on l.token = ${token} and l.submitted_at is null join public.judges j on j.id = l.judge_id and j.deleted_at is null and j.status = 'confirmed'
        join public.judging_rounds r on r.event_id = j.event_id and r.status = 'open' join public.judging_entries e on e.id = x.entry and e.event_id = j.event_id
        on conflict (judge_id, entry_id) do update set marks = excluded.marks, knows = excluded.knows, complete = excluded.complete, updated_at = now()`,
      db`update public.judge_links l set submitted_at = now() from public.judges j, public.judging_rounds r
        where ${submit === true} and l.token = ${token} and l.submitted_at is null and j.id = l.judge_id and r.event_id = j.event_id and r.status = 'open'
          and not exists (select 1 from public.judging_entries e where e.event_id = j.event_id
            and not exists (select 1 from public.judge_marks m where m.entry_id = e.id and m.judge_id = l.judge_id and m.complete)) returning l.judge_id`,
    ])
    if (!held.length) return { error: 'Marking has just closed. Your last change was not saved' }
    if (submit === true && !sent.length) return { error: 'Some teams do not have all their marks yet' }
    return {}
  } catch (error: any) {
    console.error('[judge]', error?.message)
    return { error: 'Your marks could not be saved. Please try again' }
  }
}
