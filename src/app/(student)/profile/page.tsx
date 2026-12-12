import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { ProfileClient } from './ProfileClient'

export const metadata: Metadata = { title: 'Profile | Nova Online 2026' }

export default async function ProfilePage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await db
    .from('users')
    .select('*, user_types(name), user_roles(name, permissions_level)')
    .eq('id', user.id)
    .single()

  return (
    <PageWrapper title="Profile" subtitle="Your details, as we have them." maxWidth="md">
      <ProfileClient userData={userData} />
    </PageWrapper>
  )
}
