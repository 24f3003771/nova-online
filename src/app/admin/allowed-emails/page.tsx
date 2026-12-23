import { createAdminClient, createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { adminOnly } from '@/lib/adminOnly'
import type { Metadata } from 'next'
import AllowedEmailsClient from './AllowedEmailsClient'
import { AllowedListSwitch, LoginSwitch } from './AllowedListSwitch'

export const metadata: Metadata = { title: 'Allowed emails | Admin Dashboard' }

export default async function AllowedEmailsPage() {
  await adminOnly()
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/')

  // Fetch initial allowed emails
  const { data: allowedEmails } = await db
    .from('allowed_emails')
    .select('id, email, created_at, users!added_by(full_name)')
    .order('created_at', { ascending: false })
  const { data: settings } = await (await createAdminClient()).from('site_settings').select('allowed_list_only, login_open').maybeSingle()
  const listOnly = settings?.allowed_list_only ?? false

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-nova-text mb-1">Allowed emails</h1>
        <p className="text-nova-text-dim text-sm">Who can register and log in. Everyone needs an @iimb.ac.in email.</p>
      </div>

      <LoginSwitch on={settings?.login_open !== false} />
      <AllowedListSwitch on={listOnly} />
      <AllowedEmailsClient initialEmails={allowedEmails || []} listOnly={listOnly} />
    </div>
  )
}
