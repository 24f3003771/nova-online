import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuctionLive } from '@/components/control/AuctionLive'
import { canRunAuction } from '@/lib/control/access'
import { liveState, loadDesk } from '@/lib/control/auction'
import { loadControl } from '@/lib/control/data'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'IPL Auction · Live' }

/** The screen to share on MS Teams. Opened from the desk with "Go Live"; the desk keeps it up to date. */
export default async function AuctionLivePage() {
  const loaded = await loadControl()
  if ('reason' in loaded) redirect(loaded.reason === 'signed-out' ? '/login' : '/admin/control')
  if (!canRunAuction(loaded.control.access, loaded.control.events)) redirect('/admin/control')
  const desk = await loadDesk()
  if (!desk) redirect('/admin/auction')
  return <AuctionLive first={liveState(desk)} />
}
