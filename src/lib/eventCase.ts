import { sql } from '@/lib/neon/sql'

/** Event id → when its case opens, for the events that are shown. Empty while the table is not there yet. */
export async function caseTimes(): Promise<Record<string, string>> {
  try {
    const rows = await sql()`select c.event_id, c.opens_at from public.event_cases c join public.events e on e.id = c.event_id where e.is_active`
    return Object.fromEntries(rows.map((r) => [r.event_id, new Date(r.opens_at).toISOString()]))
  } catch (error: any) {
    if (error?.code === '42P01') return {}
    throw error
  }
}

/** The case itself. Before its time the PDF does not even leave the database. */
export async function loadCase(eventId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return null
  const [row] = await sql()`select c.file_name, c.opens_at, ceil(extract(epoch from c.opens_at - now()))::int as wait, case when c.opens_at <= now() then c.pdf end as pdf
    from public.event_cases c join public.events e on e.id = c.event_id where c.event_id = ${eventId} and e.is_active`
  return row ? { fileName: row.file_name as string, opensAt: new Date(row.opens_at), wait: Number(row.wait), pdf: row.pdf as Buffer | null } : null
}
