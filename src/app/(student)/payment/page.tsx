import { createClient } from '@/lib/neon/server'
import { redirect } from 'next/navigation'
import { PaymentForm } from './PaymentForm'
import type { Metadata } from 'next'
import { PageWrapper } from '@/components/layout/PageWrapper'

export const metadata: Metadata = {
  title: 'Payment | Nova Online 2026',
  description: 'Submit your payment to confirm your registration for Nova Online 2026.',
}

export default async function PaymentPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  // Fetch current user row and latest submission
  const { data: userData } = await db
    .from('users')
    .select('*, user_roles(name, permissions_level)')
    .eq('id', user.id)
    .single()

  const { data: submission } = await db
    .from('payment_submissions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const paymentStatus = userData?.payment_status ?? 'pending'

  return (
    <PageWrapper title="Payment" subtitle={paymentStatus === 'approved' ? 'All settled.' : 'Pay by UPI, then tell us the transaction number.'} maxWidth="md">
      <PaymentForm userData={userData} submission={submission} userId={user.id} />
    </PageWrapper>
  )
}
