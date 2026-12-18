import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdWarDesk } from '@/components/control/AdWarDesk'
import { canRunAdWar } from '@/lib/control/access'
import { loadIdeas } from '@/lib/control/adWar'
import { loadControl } from '@/lib/control/data'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ad War draw | Admin' }

/** The Ad War desk: the absurd products, and the random draw that gives one to each zone. */
export default async function AdWarPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) redirect(loaded.reason === 'signed-out' ? '/login' : '/admin/control')
  if (!canRunAdWar(loaded.control.access, loaded.control.events)) redirect('/admin/control')
  const ideas = await loadIdeas()

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="font-display text-4xl">Ad War draw</h1>
        <p className="text-sm text-nova-text-dim">Eight absurd products, one for each zone. Go Live opens the screen to share on MS Teams, where the draw runs.</p>
      </header>
      {ideas
        ? <AdWarDesk ideas={ideas} />
        : <div className="slab p-8 text-center"><h2 className="font-display text-3xl">The draw is not set up yet</h2><p className="mt-2">Run neon/changes/2026-12-19-ad-war-draw.sql on the database first.</p></div>}
    </div>
  )
}
