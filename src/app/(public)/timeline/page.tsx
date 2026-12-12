import { TimelineView } from '@/components/sections/TimelineView'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta('/timeline', 'Events and Timeline | Nova Online 2026, IIM Bangalore',
  'Dates, times and deadlines for every event at Nova Online 2026, the IIM Bangalore BBA DBE fest.')

export const dynamic = 'force-dynamic'

export default function TimelinePage() {
  return <TimelineView showRegisterButton={true} />
}
