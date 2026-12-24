import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { LineupPick } from '@/components/LineupPick'
import { loadLineupPick } from '@/lib/control/auction'
import { caseTimes } from '@/lib/eventCase'
import { getLeaderboard } from '@/lib/leaderboard'
import { createClient, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { DEMO_EMAIL, loadMine } from '@/lib/roster'
import { EventsClient } from './EventsClient'

export const metadata: Metadata = { title: 'Events | Nova Online 2026' }

export default async function EventsPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')
  const email: string = isDemo() ? DEMO_EMAIL : user.email

  const [events, cases, mine, board, pick] = await Promise.all([
    // Events that are shown, where the category is shown too (or there is none)
    // As JSON, so dates and times arrive as text the way the rest of the site reads them
    sql()`select to_jsonb(e) || jsonb_build_object('categories', case when c.id is null then null else jsonb_build_object('id', c.id, 'title', c.title, 'status', c.status) end) as row
      from public.events e left join public.categories c on c.id = e.category_id
      where e.is_active and (c.id is null or c.status = 'active') order by e.event_date nulls last, e.start_time nulls last, e.title`.then((rows) => rows.map((r) => r.row)),
    caseTimes().catch((error) => { console.error('[cases]', error.message); return {} }),
    loadMine(email).catch((error) => { console.error('[my entries]', error.message); return {} }),
    getLeaderboard().catch((error) => { console.error('[leaderboard]', error.message); return null }),
    loadLineupPick(email).catch((error) => { console.error('[lineup]', error.message); return null }),
  ])

  // Where this student's team, or the student, won something
  const myRanks: Record<string, number> = {}
  const entryIds = Object.values(mine).map((m) => m.entry.id)
  if (entryIds.length) {
    const won = await sql()`select event_id, rank from public.event_winners where entry_id = any(${entryIds}::uuid[])`.catch(() => [])
    for (const w of won) myRanks[w.event_id] = w.rank
  }

  return (
    <PageWrapper title="Events" subtitle="Read the rules, see your team and hand in your work. Your Zonal Representative signs your zone up.">
      {pick && <LineupPick pick={pick} />}
      <EventsClient events={events as any[]} cases={cases} mine={mine} wins={(board?.events || []).flatMap((event) => event.wins)} myRanks={myRanks} myEmail={email.toLowerCase()} />
    </PageWrapper>
  )
}
