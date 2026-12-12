import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, getMe } from '@/lib/neon/server'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 1. Verify caller is admin (level >= 4)
    const me = await getMe()
    if (!me || me.roleLevel < 4) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    const body = await request.json()
    const { submissionId, userId, action, adminNote } = body

    // action can be: 'approve' | 'reject' | 'reset' (reset → back to pending)
    if (!submissionId || !userId || !['approve', 'reject', 'reset'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
    }

    const admin = await createAdminClient()

    // Map action → DB statuses
    const submissionStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'pending'
    const paymentStatus    = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'pending'

    // Update payment_submissions
    const { error: submissionErr } = await admin
      .from('payment_submissions')
      .update({
        status:      submissionStatus,
        admin_note:  action === 'reject' ? adminNote : null,
        reviewed_by: me.id,
      })
      .eq('id', submissionId)

    if (submissionErr) {
      return NextResponse.json({ error: `Submission update failed: ${submissionErr.message}` }, { status: 500 })
    }

    const { error: userErr } = await admin
      .from('users')
      .update({ payment_status: paymentStatus })
      .eq('id', userId)

    if (userErr) {
      return NextResponse.json({ error: `User update failed: ${userErr.message}` }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 })
  }
}
