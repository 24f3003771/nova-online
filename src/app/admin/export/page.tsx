import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { ExportClient } from './ExportClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Export | Admin' }

export default async function ExportPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await db
    .from('users').select('user_roles(permissions_level)').eq('id', user.id).single()
  const level = (userData?.user_roles as any)?.permissions_level ?? 1
  if (level < 4) redirect('/admin/control')

  return <ExportClient />
}
