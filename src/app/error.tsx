'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { PageWrapper } from '@/components/layout/PageWrapper'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <PageWrapper title="That did not load" subtitle="Our fault, not yours. Give us a moment." maxWidth="sm">
      <div className="flex flex-col items-center gap-6 text-center">
        <p className="max-w-[42ch] text-lg leading-relaxed">Try once more. If it keeps happening, go back to the home page and come in again.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => reset()} className="nova-btn-primary">Try again</button>
          <Link href="/" className="nova-btn-quiet">Back to campus</Link>
        </div>
      </div>
    </PageWrapper>
  )
}
