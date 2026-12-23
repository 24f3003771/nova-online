import { coverFacts, taglineOf } from '@/lib/control/cover'
import { INTERNAL_SECTIONS, SECTIONS, type SectionKey } from '@/lib/control/document'
import { sql } from '@/lib/neon/sql'

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

/** What students read about an event that is open: the Ready sections of its document, and its heads. */
export async function loadEventDetails(id: string) {
  if (!isId(id)) return null
  const db = sql()
  const [event] = await db`select id, title, venue, participation_type, team_size_min, team_size_max, open_entry, event_date::text as event_date, end_date::text as end_date, start_time::text as start_time, end_time::text as end_time from public.events where id = ${id} and is_active`
  if (!event) return null
  const [heads, rows] = await Promise.all([
    db`select c.full_name, c.email from public.event_heads h join public.crew c on c.id = h.crew_id where h.event_id = ${id} and c.deleted_at is null order by h.slot`,
    db`select section, body from public.event_sections where event_id = ${id} and status = 'ready'`,
  ])
  const body = new Map(rows.map((r) => [r.section as string, r.body as string]))
  // Only Ready sections, in reading order. Our own planning (resources, additional) never goes out.
  const sections = SECTIONS.filter(({ key }) => !INTERNAL_SECTIONS.includes(key) && body.get(key)).map(({ key }) => ({ key: key as SectionKey, body: body.get(key)! }))
  const facts = coverFacts(event)
  const tagline = taglineOf(body.get('overview'))
  return { tagline, title: event.title as string, heads: heads.map((h) => ({ name: h.full_name as string, email: h.email as string | null })), sections, facts }
}
