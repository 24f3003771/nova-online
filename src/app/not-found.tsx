import Link from 'next/link'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { AutoRickshaw } from '@/components/campus/SceneArt'

export default function NotFound() {
  return (
    <PageWrapper title="Not on the campus map" subtitle="Error 404. You wandered off, but the party is close by." maxWidth="sm">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="w-64"><AutoRickshaw /></div>
        <p className="max-w-[40ch] text-lg leading-relaxed">This page does not exist, and the auto driver has never heard of it either. The way back to campus, though, every driver knows.</p>
        <Link href="/" className="nova-btn-primary">Back to campus</Link>
      </div>
    </PageWrapper>
  )
}
