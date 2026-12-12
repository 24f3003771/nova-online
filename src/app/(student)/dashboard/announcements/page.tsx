import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { AnnouncementsClient } from './AnnouncementsClient'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { EmptyLawn } from '@/components/campus/EmptyLawn'

export const metadata: Metadata = { title: 'Notice board | Nova Online 2026' }

export default async function AnnouncementsPage(props: { searchParams: Promise<{ filter?: string, page?: string }> }) {
  const searchParams = await props.searchParams;
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const filter = searchParams.filter || 'all'
  const page = parseInt(searchParams.page || '1', 10)
  const pageSize = 10
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = db
    .from('announcements')
    .select('*, users(full_name)', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (filter === 'today') {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    query = query.gte('created_at', today.toISOString())
  } else if (filter === 'week') {
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    query = query.gte('created_at', weekAgo.toISOString())
  } else if (filter === 'month') {
    const monthAgo = new Date()
    monthAgo.setMonth(monthAgo.getMonth() - 1)
    query = query.gte('created_at', monthAgo.toISOString())
  }

  const { data: rawAnnouncements, count } = await query.range(from, to)
  const announcements = rawAnnouncements as any[] || []
  const totalPages = Math.ceil((count || 0) / pageSize)

  return (
    <PageWrapper title="Notice board" subtitle="News and changes, newest first." maxWidth="md">
      <nav aria-label="Filter by date" className="mb-8 flex flex-wrap gap-1">
        {[
          { value: 'all', label: 'All' },
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'Last 7 days' },
          { value: 'month', label: 'Last month' },
        ].map(f => (
          <Link
            key={f.value}
            href={`/dashboard/announcements?filter=${f.value}&page=1`}
            aria-current={filter === f.value ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center rounded-full px-5 font-bold transition-all ${filter === f.value ? 'bg-nova-primary text-white' : 'hover:text-nova-primary'}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {announcements.length > 0 ? (
        <AnnouncementsClient announcements={announcements} filter={filter} page={page} totalPages={totalPages} />
      ) : (
        <EmptyLawn title="All quiet on campus">
          {filter === 'all' ? 'No notices yet. When something changes, you will read it here first.' : 'Nothing was posted in this period. Try a longer one.'}
        </EmptyLawn>
      )}
    </PageWrapper>
  )
}
