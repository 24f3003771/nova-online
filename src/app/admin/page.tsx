import { createAdminClient, createClient } from '@/lib/neon/server'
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
    admin.from('registrations').select('*', { count: 'exact', head: true }),
    admin.from('events').select('*', { count: 'exact', head: true }).eq('is_active', true),
    admin.from('registrations').select('*, events(title)').order('created_at', { ascending: false }).limit(8),
  ])

  // Manually map user names to avoid "multiple relationship" embedding errors
  const userIds = new Set<string>()
  rawRecentSignUps?.forEach((r: any) => { if (r.user_id) userIds.add(r.user_id) })

  const userNames: Record<string, { full_name: string; email: string }> = {}
  if (userIds.size > 0) {
    const { data: usersData } = await admin.from('users').select('id, full_name, email').in('id', Array.from(userIds))
    usersData?.forEach((u: any) => { userNames[u.id] = { full_name: u.full_name, email: u.email } })
  }

  const recentSignUps = (rawRecentSignUps || []).map((r: any) => ({
    ...r,
    users: userNames[r.user_id] || { full_name: 'Unknown', email: '' }
  }))

  const stats = [
    { label: 'People registered', value: totalUsers || 0, icon: Users },
    { label: 'Event sign-ups', value: totalSignUps || 0, icon: List },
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
            <List size={16} className="text-nova-success" /> Latest sign-ups
          </h2>
          <a href="/admin/registrations" className="text-xs text-nova-primary hover:text-nova-primary-light transition-colors">View all</a>
        </div>
        <div className="divide-y divide-nova-ink/10">
          {recentSignUps.map((r: any) => (
            <div key={r.id} className="flex items-center justify-between px-5 py-3 hover:bg-nova-ink/5 transition-colors">
              <div className="min-w-0">
                <p className="text-nova-text text-sm font-medium truncate">{r.users.full_name}</p>
                <p className="text-nova-muted text-xs truncate">{r.events?.title}</p>
              </div>
              <span className="shrink-0 ml-3 text-nova-muted text-xs">{formatIST(r.created_at, 'MMM d')}</span>
            </div>
          ))}
          {!recentSignUps.length && (
            <p className="text-nova-muted text-sm text-center py-8">No event sign-ups yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
