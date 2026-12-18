import { createAdminClient, createClient } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { zoneName } from '@/lib/zones'
import { redirect } from 'next/navigation'
import { Users, List, Calendar } from 'lucide-react'
import { formatIST } from '@/lib/utils/dateUtils'
import { adminOnly } from '@/lib/adminOnly'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Admin | Nova Online' }

export default async function AdminDashboard() {
  await adminOnly()
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const admin = await createAdminClient()

  const [
    { count: totalUsers },
    { count: totalSignUps },
    { count: totalEvents },
    { data: rawRecentSignUps },
  ] = await Promise.all([
    admin.from('users').select('*', { count: 'exact', head: true }),
    sql()`select count(*)::int as n from public.entry_members`.then(([r]) => ({ count: r.n as number })).catch(() => ({ count: 0 })),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('is_active', true),
    // The latest teams (or people) put in from the ZR lists
    sql()`select e.id, e.name, e.zone, e.created_at, v.title, count(m.id)::int as people from public.entries e join public.events v on v.id = e.event_id
      left join public.entry_members m on m.entry_id = e.id group by e.id, v.title order by e.created_at desc, e.name limit 8`.then((rows) => ({ data: rows })).catch(() => ({ data: [] as any[] })),
  ])

  const recentSignUps = rawRecentSignUps || []

  const stats = [
    { label: 'People registered', value: totalUsers || 0, icon: Users },
    { label: 'On the ZR lists', value: totalSignUps || 0, icon: List },
    { label: 'Live events', value: totalEvents || 0, icon: Calendar },
  ]

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-nova-text mb-1">Admin office</h1>
        <p className="text-nova-text-dim text-sm">{formatIST(new Date(), 'EEEE, d MMMM')}. Everything behind the fest, in one place.</p>
      </div>

      <dl className="slab mb-8 grid grid-cols-1 gap-px overflow-hidden bg-nova-ink/10 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-white p-5 sm:p-6">
            <dt className="mt-1 flex items-center gap-2 text-sm font-semibold text-nova-text-dim"><Icon size={16} className="shrink-0 text-nova-primary" aria-hidden="true" />{label}</dt>
            <dd className="font-display text-5xl leading-none">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Recent sign-ups */}
      <div className="slab overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-nova-ink/10">
          <h2 className="font-display font-semibold text-nova-text flex items-center gap-2">
            <List size={16} className="text-nova-success" /> Latest from the ZR lists
          </h2>
          <a href="/admin/registrations" className="text-xs text-nova-primary hover:text-nova-primary-light transition-colors">View all</a>
        </div>
        <div className="divide-y divide-nova-ink/10">
          {recentSignUps.map((r: any) => (
            <div key={r.id} className="flex items-center justify-between px-5 py-3 hover:bg-nova-ink/5 transition-colors">
              <div className="min-w-0">
                <p className="text-nova-text text-sm font-medium truncate">{r.name}{r.people > 1 ? `, ${r.people} people` : ''}</p>
                <p className="text-nova-muted text-xs truncate">{r.title}, {zoneName(r.zone)}</p>
              </div>
              <span className="shrink-0 ml-3 text-nova-muted text-xs">{formatIST(r.created_at, 'MMM d')}</span>
            </div>
          ))}
          {!recentSignUps.length && (
            <p className="text-nova-muted text-sm text-center py-8">No names from the ZRs yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
