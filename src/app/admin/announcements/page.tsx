import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { AdminAnnouncementsClient } from './AdminAnnouncementsClient'
import { adminOnly } from '@/lib/adminOnly'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Manage Announcements | Admin' }

export default async function AdminAnnouncementsPage() {
  await adminOnly()
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const { data: announcements } = await db
    .from('announcements')
    .select('*, users(full_name)')
    .order('created_at', { ascending: false })

  return <AdminAnnouncementsClient announcements={announcements || []} creatorId={user.id} />
}
