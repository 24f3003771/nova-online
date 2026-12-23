'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { ChevronDown, Mail } from 'lucide-react'
import { readEventDetails } from '@/actions/eventDetails'
import { sectionTitle } from '@/lib/control/document'

const Markdown = dynamic(() => import('@/components/control/Markdown').then((m) => m.Markdown))

type Found = Awaited<ReturnType<typeof readEventDetails>>

/** Guests get the copy that is kept for a minute, without the heads. */
async function readAsGuest(eventId: string): Promise<Found> {
  const answer = await fetch(`/api/event-details/${eventId}`)
  if (answer.status === 404) return null
  if (!answer.ok) throw new Error('The event details did not load')
  return answer.json()
}

/** Everything about an event, to read right here: the first part is open, the others open on a tap. */
export function EventDetails({ eventId, guest }: { eventId: string; guest?: boolean }) {
  const [found, setFound] = useState<Found | 'loading' | 'failed'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    setFound('loading')
    const read = guest ? readAsGuest(eventId) : readEventDetails(eventId)
    read.then((d) => { if (current) setFound(d) }, () => { if (current) setFound('failed') })
    return () => { current = false }
  }, [eventId, guest, attempt])

  if (found === 'loading') return <p role="status" className="rounded-md border border-nova-ink/15 p-5 text-nova-text-dim">Loading the event details…</p>
  if (found === 'failed') return (
    <p role="alert" className="rounded-md border border-nova-ink/15 p-5">
      The event details could not be loaded. <button onClick={() => setAttempt(attempt + 1)} className="font-bold text-nova-primary underline underline-offset-4">Try again</button>
    </p>
  )
  if (!found?.sections.length) return null
  return (
    <section aria-label="Event details">
      <h3 className="font-display text-2xl">Event details</h3>
      <div className="mt-3 divide-y divide-nova-ink/10 rounded-md border border-nova-ink/15">
        {found.sections.map((section, i) => (
          <details key={section.key} open={i === 0} className="group">
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-lg font-bold hover:text-nova-primary group-open:text-nova-primary sm:px-5 [&::-webkit-details-marker]:hidden">
              {sectionTitle(section.key)}
              <ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-5 sm:px-5"><Markdown body={section.body} /></div>
          </details>
        ))}
      </div>
      {found.heads.length > 0 && (
        <div className="mt-4 rounded-md bg-nova-bg px-5 py-4">
          <h4 className="font-bold">Questions? Ask the event heads</h4>
          <ul className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
            {found.heads.map((h) => (
              <li key={h.name}>
                <span className="font-semibold">{h.name}</span>
                {h.email && <a href={`mailto:${h.email}`} className="flex items-center gap-1.5 break-all text-sm font-semibold text-nova-primary underline underline-offset-4"><Mail size={14} aria-hidden="true" /> {h.email}</a>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
