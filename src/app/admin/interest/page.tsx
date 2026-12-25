import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { InterestAdmin, type InterestRow } from '@/components/events/InterestAdmin'
import { sql } from '@/lib/neon/sql'
import { loadUniqueStudents } from '@/lib/outsideSignups'
import { maySeeInterest } from '@/lib/signups'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Interest | Admin' }

/** Who would like to take part, by zone and batch, to share with each Zonal Representative. */
export default async function InterestPage() {
  if (!(await maySeeInterest())) redirect('/')

  const [events, rows] = await Promise.all([
    sql()`select id, title from public.events where not open_entry order by event_date nulls last, start_time nulls last, title`,
    sql()`select id, event_id, full_name, email, phone, zone, batch, created_at from public.interests order by created_at`,
  ])
  const signups = rows as InterestRow[]
  return <InterestAdmin unique={await loadUniqueStudents(signups)} events={events as { id: string; title: string }[]} rows={rows.map((r) => ({ ...r, created_at: r.created_at.toISOString() })) as InterestRow[]} />
}
