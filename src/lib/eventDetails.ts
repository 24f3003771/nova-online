import { coverFacts, taglineOf } from '@/lib/control/cover'
import { INTERNAL_SECTIONS, SECTIONS, type SectionKey } from '@/lib/control/document'
import { sql } from '@/lib/neon/sql'

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

/** People besides the two heads to ask about an event, by their id in the crew list, and what for */
const ALSO_ASK: Record<string, { id: string; about: string }> = { "Director's Cut": { id: '9985bade-efdb-4cd1-bfa7-da5e5714ccce', about: 'topics' } }

/** What students read about an event that is open: the Ready sections of its document, and its heads. */
export async function loadEventDetails(id: string) {
  if (!isId(id)) return null
  const db = sql()
  const [event] = await db`select id, title, venue, participation_type, team_size_min, team_size_max, open_entry, event_date::text as event_date, end_date::text as end_date, start_time::text as start_time, end_time::text as end_time from public.events where id = ${id} and is_active`
  if (!event) return null
  const extra = ALSO_ASK[event.title as string]
  const [heads, rows, others] = await Promise.all([
    db`select c.full_name, c.email from public.event_heads h join public.crew c on c.id = h.crew_id where h.event_id = ${id} and c.deleted_at is null order by h.slot`,
    db`select section, body from public.event_sections where event_id = ${id} and status = 'ready'`,
    extra ? db`select full_name, email from public.crew where id = ${extra.id} and deleted_at is null` : [],
  ])
  const body = new Map(rows.map((r) => [r.section as string, r.body as string]))
  // Only Ready sections, in reading order. Our own planning (resources, additional) never goes out.
  const sections = SECTIONS.filter(({ key }) => !INTERNAL_SECTIONS.includes(key) && body.get(key)).map(({ key }) => ({ key: key as SectionKey, body: body.get(key)! }))
  const facts = coverFacts(event)
  const tagline = taglineOf(body.get('overview'))
  return { tagline, title: event.title as string, heads: [...heads, ...others.map((o) => ({ ...o, full_name: `${o.full_name} (${extra.about})` }))].map((h: any) => ({ name: h.full_name as string, email: h.email as string | null })), sections, facts }
}
