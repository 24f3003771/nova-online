import type { Metadata } from 'next'
import { TimelineView } from '@/components/sections/TimelineView'

export const metadata: Metadata = {
  title: 'Timeline | Nova Online 2026',
}

export const dynamic = 'force-dynamic'

export default function DashboardTimeline() {
  return <TimelineView showRegisterButton={false} />
}
