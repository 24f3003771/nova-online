'use server'

import { revalidatePath } from 'next/cache'
import { loadLineupPick, saveLineup, type Lineup } from '@/lib/control/auction'
import { getMe, isDemo } from '@/lib/neon/server'
import { DEMO_EMAIL } from '@/lib/rosterShared'

/** A team names its playing 11, captain and vice captain, once, after the bidding is closed. Later only the auction desk can change it. */
export async function chooseLineup(lineup: Lineup): Promise<{ error?: string }> {
  try {
    const me = await getMe().catch(() => null)
    const email = me?.email?.toLowerCase() ?? (isDemo() ? DEMO_EMAIL : null)
    if (!email) return { error: 'Please log in again' }
    const pick = await loadLineupPick(email)
    if (!pick) return { error: 'The bidding is not closed, or you are not on the IPL Auction list of your zone' }
    if (!pick.mayChoose) return { error: `Only your team leader, ${pick.leader}, can choose` }
    await saveLineup(pick.teamId, lineup, pick.me, false)
  } catch (error: any) {
    // Raised by auction_lineup: already in plain words
    if (error?.code === 'P0001') return { error: error.message }
    console.error('[lineup]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/dashboard/events')
  revalidatePath('/admin/auction')
  return {}
}
