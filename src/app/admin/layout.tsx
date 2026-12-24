import { createClient, createAdminClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { AdminSidebar } from '@/components/layout/AdminSidebar'
import { canReadSignups, canRunAdWar, canRunAuction, canRunFeud } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/')

  // The second one: people taken off the allowed list get kicked out. Only admins may read that list, so the server looks.
  const admin = await createAdminClient()
  const [{ data: userData }, { data: allowedUsers, error }] = await Promise.all([
    db.from('users').select('full_name, email, user_roles(permissions_level)').eq('id', user.id).single(),
    admin.from('allowed_emails').select('id').eq('email', user.email).limit(1),
  ])

  const roleLevel = (userData?.user_roles as any)?.permissions_level ?? 1
  if (roleLevel < 2) redirect('/')

  if (!error && !allowedUsers?.length) redirect('/login?error=not_allowed')

  const control = await loadControl().catch(() => null)
  const auction = !!control && !('reason' in control) && canRunAuction(control.control.access, control.control.events)
  const adWar = !!control && !('reason' in control) && canRunAdWar(control.control.access, control.control.events)
  const feud = !!control && !('reason' in control) && canRunFeud(control.control.access, control.control.events)
  const signups = !!control && !('reason' in control) && canReadSignups(control.control.access)

  return (
    <div className="min-h-screen flex bg-transparent print:block">
      <AdminSidebar
        roleLevel={roleLevel}
        userName={userData?.full_name || 'Admin'}
        userEmail={userData?.email || ''}
        auction={auction}
        adWar={adWar}
        feud={feud}
        signups={signups}
      />
      <main className="flex-1 md:ml-60 pt-14 md:pt-0 overflow-y-auto has-[.ProseMirror]:min-w-0 has-[.ProseMirror]:overflow-visible print:ml-0 print:overflow-visible print:pt-0">
        {children}
      </main>
    </div>
  )
}
