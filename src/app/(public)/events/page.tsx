import type { Metadata } from 'next'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { EventsClient } from '@/app/(student)/dashboard/events/EventsClient'
import { caseTimes } from '@/lib/eventCase'
import { getLeaderboard } from '@/lib/leaderboard'
import { orKeepLastPage } from '@/lib/keptPage'
import { sql } from '@/lib/neon/sql'

export const metadata: Metadata = { title: 'Events | Nova Online 2026', description: 'Every event of Nova Online 2026: when, where, the rules and the points for your zone.' }
// Made again at most once a minute, for everyone (see lib/keptPage). It must not read cookies.
export const dynamic = 'force-static'
export const revalidate = 60

/** What only logged-in students and the team need: contacts, the group chat and our own planning. */
const PRIVATE = ['organizer_contact', 'organizer_name', 'group_join_link', 'created_by', 'judges_needed'] as const
const hideFromGuests = (row: Record<string, unknown>) => Object.fromEntries(Object.entries(row).filter(([key]) => !(PRIVATE as readonly string[]).includes(key)))

/** All events, for anyone. A student who is logged in is sent to their own page by the middleware. */
export default async function PublicEventsPage() {
  const [events, cases, board] = await Promise.all([
    sql()`select to_jsonb(e) || jsonb_build_object('categories', case when c.id is null then null else jsonb_build_object('id', c.id, 'title', c.title, 'status', c.status) end) as row
      from public.events e left join public.categories c on c.id = e.category_id
      where e.is_active and (c.id is null or c.status = 'active') order by e.event_date nulls last, e.start_time nulls last, e.title`.then((rows) => rows.map((r) => hideFromGuests(r.row))).catch((error) => orKeepLastPage(error, [])),
    caseTimes().catch((error) => orKeepLastPage(error, {})),
    getLeaderboard().catch((error) => orKeepLastPage(error, null)),
  ])

  return (
    <PageWrapper title="Events" subtitle="Every event of NOVA ’26. Your Zonal Representative signs your zone up. Log in to see your team and hand in your work.">
      <EventsClient guest events={events as any[]} cases={cases} mine={{}} wins={(board?.events || []).flatMap((event) => event.wins)} myRanks={{}} myEmail="" />
    </PageWrapper>
  )
}
