import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { RosterClient } from '@/components/control/Roster'
import { canEnterRoster } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { createClient } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { loadEntries } from '@/lib/roster'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Registrations | Admin' }

/** The lists from the Zonal Representatives, event by event. Only the website admins put them in; L4 can read them. */
export default async function RegistrationsPage({ searchParams }: { searchParams: { event?: string } }) {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/')
  const { data: me } = await db.from('users').select('user_roles(permissions_level)').eq('id', user.id).single()
  if (((me?.user_roles as any)?.permissions_level ?? 1) < 4) redirect('/')

  const loaded = await loadControl()
  const mayEnter = !('reason' in loaded) && canEnterRoster(loaded.control.access, loaded.control.demo)

  const listed = await sql()`select id, title, participation_type, team_size_min, team_size_max, teams_per_zone, list_columns from public.events
    where not open_entry order by event_date nulls last, start_time nulls last, title` as any[]
  const event = listed.find((e) => e.id === searchParams.event) ?? listed[0] ?? null

  const counts = await sql()`select e.event_id, count(distinct e.id)::int as entries, count(m.id)::int as people
    from public.entries e left join public.entry_members m on m.entry_id = e.id group by e.event_id`.catch(() => [])
  const entries = event ? await loadEntries(event.id) : []
  const emails = entries.flatMap((e) => e.members.map((m) => m.email))
  const accounts = emails.length ? (await sql()`select lower(email) as email from public.users where lower(email) = any(${emails})`).map((r) => r.email as string) : []

  const withCounts = listed.map((e) => ({ ...e, ...(counts.find((c: any) => c.event_id === e.id) ?? { entries: 0, people: 0 }) }))
  return (
    <RosterClient
      key={event?.id ?? 'none'}
      events={withCounts}
      event={withCounts.find((e) => e.id === event?.id) ?? null}
      entries={entries}
      accounts={accounts}
      mayEnter={mayEnter}
    />
  )
}
