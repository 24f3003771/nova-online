import 'server-only'
import { sql } from '@/lib/neon/sql'
import { uniqueStudents, type Signup } from '@/lib/uniqueStudents'
import { ZONES } from '@/lib/zones'

export type UniqueCount = {
  total: number; batches: Record<string, number>; zones: { zone: string; total: number; batches: Record<string, number> }[]; sources: string[]
  /** From the form on the website only: the lists from outside do not keep the events. picks: how many chose one, two, and three or more. */
  form: { total: number; picks: number[]; events: Record<string, number> }
}
export type FormRow = { event_id: string; full_name: string; email: string; phone: string; zone: string; batch: string }

/** Everybody who signed up, on the website or on a list of a Zonal Representative, one line for each time. */
export async function loadSignups(form: FormRow[]): Promise<{ lines: Signup[]; sources: string[] }> {
  const outside = await sql()`select source, full_name as name, emails, phone, roll, zone, batch from public.outside_signups order by source, id`
    .catch((error: any) => { if (error?.code === '42P01') return []; throw error }) as Signup[]
  return {
    lines: [...form.map((r) => ({ name: r.full_name, emails: [r.email], phone: r.phone, roll: '', zone: r.zone, batch: r.batch, source: '', event: r.event_id })), ...outside],
    sources: Array.from(new Set(outside.map((o) => o.source))),
  }
}

/** How many different students signed up, on the website or on a list of a Zonal Representative. */
export async function loadUniqueStudents(rows: FormRow[]): Promise<UniqueCount> {
  const { lines, sources } = await loadSignups(rows)
  const students = uniqueStudents(lines)
  const count = (list: typeof students) => {
    const batches: Record<string, number> = {}
    for (const s of list) batches[s.batch] = (batches[s.batch] ?? 0) + 1
    return { total: list.length, batches }
  }
  const picked = students.map((s) => Array.from(new Set(s.lines.flatMap((l) => l.event ?? [])))).filter((ids) => ids.length)
  const events: Record<string, number> = {}
  for (const id of picked.flat()) events[id] = (events[id] ?? 0) + 1
  return {
    ...count(students), sources,
    zones: ZONES.map((zone) => ({ zone, ...count(students.filter((s) => s.zone === zone)) })),
    form: { total: picked.length, picks: [picked.filter((p) => p.length === 1).length, picked.filter((p) => p.length === 2).length, picked.filter((p) => p.length > 2).length], events },
  }
}
