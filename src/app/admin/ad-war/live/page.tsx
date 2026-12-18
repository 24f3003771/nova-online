import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdWarLive } from '@/components/control/AdWarLive'
import { canRunAdWar } from '@/lib/control/access'
import { loadIdeas } from '@/lib/control/adWar'
import { loadControl } from '@/lib/control/data'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ad War · Live draw' }

/** The screen to share on MS Teams: the zones on one side, the ideas on the other, and the button that runs the draw. */
export default async function AdWarLivePage() {
  const loaded = await loadControl()
  if ('reason' in loaded) redirect(loaded.reason === 'signed-out' ? '/login' : '/admin/control')
  if (!canRunAdWar(loaded.control.access, loaded.control.events)) redirect('/admin/control')
  const ideas = await loadIdeas()
  if (!ideas) redirect('/admin/ad-war')
  return <AdWarLive first={ideas} />
}
