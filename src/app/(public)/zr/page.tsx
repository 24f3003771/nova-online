import type { Metadata } from 'next'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { ZrCode } from '@/components/zr/ZrCode'
import { ZrLists } from '@/components/zr/ZrLists'
import { listEvents, myZone, savedLists } from '@/lib/zr'
import { isLate } from '@/lib/zrShared'
import { zoneName } from '@/lib/zones'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Zone lists', robots: { index: false, follow: false } }

/** Where a Zonal Representative fills in who plays, opened with the code of the zone. No login needed. */
export default async function ZrPage() {
  const zone = await myZone()
  if (!zone) return (
    <PageWrapper title="Zone lists" subtitle="For Zonal Representatives. Enter your zone code to fill in the names for each event." maxWidth="sm"><ZrCode /></PageWrapper>
  )
  const [events, lists] = await Promise.all([listEvents(), savedLists(zone)])
  return (
    <PageWrapper title={zoneName(zone)} subtitle="Choose an event, type the names and save. You can come back and edit until the deadline." maxWidth="lg">
      <ZrLists key={zone} events={events} lists={lists} late={events.filter((e) => isLate(e)).map((e) => e.id)} />
    </PageWrapper>
  )
}
