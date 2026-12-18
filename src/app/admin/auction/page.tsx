import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Auction, type View } from '@/components/control/Auction'
import { ViewAs } from '@/components/control/Bits'
import { canRunAuction } from '@/lib/control/access'
import { loadDesk } from '@/lib/control/auction'
import { loadControl } from '@/lib/control/data'
import { DEPARTMENTS } from '@/lib/control/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'IPL Auction | Admin' }
const VIEWS: View[] = ['stage', 'players', 'teams', 'results']

/** The IPL Auction desk. Only the people who run the auction see it: the ratings and the money left stay here. */
export default async function AuctionPage({ searchParams }: { searchParams: { view?: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) redirect(loaded.reason === 'signed-out' ? '/login' : '/admin/control')
  const { access, demo, crew, events } = loaded.control
  if (!canRunAuction(access, events)) redirect('/admin/control')
  const desk = await loadDesk()
  const view = VIEWS.includes(searchParams.view as View) ? (searchParams.view as View) : 'stage'

  return (
    <div className="p-6 lg:p-8">
      {demo && <ViewAs current={access.crewId ?? ''} people={crew.map((c) => ({ id: c.id, label: `${c.full_name} (${DEPARTMENTS[c.department]})` }))} />}
      <header className="mb-6">
        <h1 className="font-display text-4xl">IPL Auction</h1>
        <p className="text-sm text-nova-text-dim">The auction desk. Only the people running the auction see this page: never share the ratings or the money left.</p>
      </header>
      {desk
        ? <Auction desk={desk} view={view} />
        : <div className="slab p-8 text-center"><h2 className="font-display text-3xl">The auction is not set up yet</h2><p className="mt-2">Run neon/changes/2026-12-18-auction.sql on the database first.</p></div>}
    </div>
  )
}
