import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { AdminUsersClient } from './AdminUsersClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Users | Admin' }

export default async function AdminUsersPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const { data: currentUser } = await db
    .from('users')
    .select('user_roles(permissions_level)')
    .eq('id', user.id)
    .single()
  const myLevel = (currentUser?.user_roles as any)?.permissions_level ?? 1
  if (myLevel < 4) redirect('/admin/control')

  const [{ data: users }, { data: roles }, { data: types }] = await Promise.all([
    db.from('users')
      .select('*, user_roles(name, permissions_level), user_types(name)')
      .order('created_at', { ascending: false }),
    db.from('user_roles').select('*').order('permissions_level'),
    db.from('user_types').select('*'),
  ])

  return (
    <AdminUsersClient
      users={users || []}
      roles={roles || []}
      types={types || []}
      myLevel={myLevel}
    />
  )
}
