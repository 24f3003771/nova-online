import { redirect } from 'next/navigation'
import { createClient } from '@/lib/neon/server'

/** Levels 4 and 5 only. Everyone else on the team goes to the control room, students to their own page. */
export async function adminOnly(): Promise<number> {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')
  const { data } = await db.from('users').select('user_roles(permissions_level)').eq('id', user.id).single()
  const level: number = data?.user_roles?.permissions_level ?? 1
  if (level < 4) redirect(level >= 2 ? '/admin/control' : '/dashboard')
  return level
}
