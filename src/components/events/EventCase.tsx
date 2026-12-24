'use client'

import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { formatIST } from '@/lib/utils/dateUtils'

/** Counts down to the case, then turns into the button that opens it. The server keeps the PDF closed until then as well. */
export function EventCase({ eventId, opensAt }: { eventId: string; opensAt: string }) {
  const opens = new Date(opensAt).getTime()
  const [now, setNow] = useState(() => Date.now())
  const open = now >= opens

  useEffect(() => {
    if (open) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [open])

  if (open) return (
    <section aria-label="The case" className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-nova-bg p-5">
      <div>
        <h3 className="font-display text-2xl">The case is live</h3>
        <p className="text-sm text-nova-text-dim">It opens as a PDF in a new tab.</p>
      </div>
      <a href={`/api/event-case/${eventId}`} target="_blank" rel="noreferrer" className="nova-btn-primary"><FileText size={18} aria-hidden="true" /> Read Case</a>
    </section>
  )

  const left = Math.ceil((opens - now) / 1000)
  const parts = [['Hours', Math.floor(left / 3600)], ['Minutes', Math.floor(left / 60) % 60], ['Seconds', left % 60]] as const
  return (
    <section aria-label="The case" className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-nova-bg p-5">
      <div>
        <h3 className="font-display text-2xl">The case goes live in</h3>
        <p className="text-sm text-nova-text-dim">{formatIST(opensAt, "EEEE, d MMMM, h:mm a")} IST. The Read Case button appears here.</p>
      </div>
      <div role="timer" className="flex gap-2 text-center">
        {parts.map(([label, value]) => (
          <div key={label} className="min-w-[72px] rounded-md bg-white px-3 py-2">
            <strong className="block text-3xl tabular-nums leading-tight text-nova-primary">{String(value).padStart(2, '0')}</strong>
            <span className="text-sm text-nova-text-dim">{label}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
