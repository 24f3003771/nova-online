import { createClient, createAdminClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { Footer } from '@/components/layout/Footer'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  // Kick out users whose email is no longer in the allowed_emails list
  // We MUST use admin client because RLS blocks students from reading this table
  const admin = await createAdminClient()
  const { data: allowedUsers, error } = await admin
    .from('allowed_emails')
    .select('id')
    .eq('email', user.email)
    .limit(1)

  if (!allowedUsers || allowedUsers.length === 0) {
    if (error) console.error('[allowed list]', error.message)
    redirect('/login?error=not_allowed')
  }

  return (
    <>
      <main>{children}</main>
      <Footer />
    </>
  )
}
