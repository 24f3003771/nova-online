import { createClient, createAdminClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { AdminEventsClient } from './AdminEventsClient'

export const metadata: Metadata = { title: 'Events | Admin' }

export default async function AdminEventsPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await db.from('users').select('user_roles(permissions_level)').eq('id', user.id).single()
  const roleLevel = (userData?.user_roles as any)?.permissions_level ?? 1
  if (roleLevel < 4) redirect('/admin/control')

  const admin = await createAdminClient()

  const [{ data: events }, { data: categories }, { data: winners }] = await Promise.all([
    admin.from('events').select('*, categories(id, title, status)').order('created_at', { ascending: false }),
    admin.from('categories').select('*').eq('status', 'active').order('title'),
    admin.from('event_winners').select('event_id'),
  ])

  const decided: Record<string, number> = {}
  for (const { event_id } of (winners as any[]) || []) decided[event_id] = (decided[event_id] || 0) + 1

  return (
    <AdminEventsClient
      events={((events as any[]) || []).map((event) => ({ ...event, rank_points: event.rank_points || [] }))}
      decided={decided}
      canManage={roleLevel >= 4}
      categories={categories || []}
      creatorId={user.id}
    />
  )
}
