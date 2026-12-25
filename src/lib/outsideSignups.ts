import 'server-only'
import { sql } from '@/lib/neon/sql'
import { uniqueStudents, type Signup } from '@/lib/uniqueStudents'
import { ZONES } from '@/lib/zones'

export type UniqueCount = { total: number; batches: Record<string, number>; zones: { zone: string; total: number; batches: Record<string, number> }[]; sources: string[] }

/** How many different students signed up, on the website or on a list of a Zonal Representative. */
export async function loadUniqueStudents(form: { full_name: string; email: string; phone: string; zone: string; batch: string }[]): Promise<UniqueCount> {
  const outside = await sql()`select source, full_name as name, emails, phone, roll, zone, batch from public.outside_signups order by source, id`
    .catch((error: any) => { if (error?.code === '42P01') return []; throw error }) as Signup[]
  const students = uniqueStudents([...form.map((r) => ({ name: r.full_name, emails: [r.email], phone: r.phone, roll: '', zone: r.zone, batch: r.batch, source: '' })), ...outside])
  const count = (list: typeof students) => {
    const batches: Record<string, number> = {}
    for (const s of list) batches[s.batch] = (batches[s.batch] ?? 0) + 1
    return { total: list.length, batches }
  }
  return { ...count(students), zones: ZONES.map((zone) => ({ zone, ...count(students.filter((s) => s.zone === zone)) })), sources: Array.from(new Set(outside.map((o) => o.source))) }
}
