import Link from 'next/link'
import { createClient } from '@/lib/neon/server'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { Moments } from '@/components/moments/Moments'
import { clock, eventWhen } from '@/lib/utils/dateUtils'
import { EmptyLawn } from '@/components/campus/EmptyLawn'

type Slot = { id: string; title: string; event_date: string; end_date: string | null; start_time: string | null; end_time: string | null; venue: string | null }

const day = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** 'Until 4:30 pm', or 'Until Sun 27 Dec, 6:00 pm' when the event runs on. */
const ends = (slot: Slot) => (slot.end_date ? `Until ${eventWhen(slot.end_date, slot.end_time)}` : slot.end_time ? `Until ${clock(slot.end_time)}` : '')

/** The schedule is whatever is published in Admin > Events, grouped by date. */
export async function TimelineView({ showRegisterButton = true }: { showRegisterButton?: boolean }) {
  const db = await createClient()
  const { data } = await db.from('events').select('id, title, event_date, end_date, start_time, end_time, venue').eq('is_active', true).order('event_date', { ascending: true })

  const days = new Map<string, Slot[]>()
  for (const slot of ((data as Slot[] | null) || []).filter((s) => s.event_date)) {
    days.set(slot.event_date, [...(days.get(slot.event_date) || []), slot])
  }
  days.forEach((slots) => slots.sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')))

  return (
    <PageWrapper title="Timeline" subtitle="What happens, where, and when." maxWidth="md">
      {days.size === 0 ? (
        <EmptyLawn
          title="Dates are not out yet"
          action={showRegisterButton ? <Link href="/register" className="nova-btn-primary">Register now</Link> : undefined}
        >
          The schedule will appear here as soon as it is fixed. Until then, keep some free evenings and some good company ready.
        </EmptyLawn>
      ) : (
        <ol className="relative grid gap-12 before:absolute before:bottom-0 before:left-[19px] before:top-2 before:w-[14px] before:rounded-full before:bg-[repeating-linear-gradient(#B79F78_0_2px,#EBDABB_2px_34px)]">
          {Array.from(days, ([date, slots]) => (
            <li key={date} className="relative pl-16">
              <span className="absolute left-2 top-1 h-9 w-9 rounded-full border-[6px] border-nova-bg bg-festiveGold" aria-hidden="true" />
              <h2 className="mb-4 font-display text-3xl leading-tight text-nova-primary sm:text-4xl">{day(date)}</h2>
              <ul className="slab divide-y divide-nova-ink/10">
                {slots.map((slot) => (
                  <li key={slot.id}>
                    <Link href={`/dashboard/events?eventId=${slot.id}`} className="group grid gap-1 px-6 py-4 transition-colors hover:bg-nova-bg sm:grid-cols-[110px_1fr] sm:items-baseline">
                    <span className="font-semibold text-nova-text-dim">{clock(slot.start_time) || 'Time later'}</span>
                    <span>
                      <span className="text-lg font-bold group-hover:text-nova-primary">{slot.title}</span>
                      {ends(slot) && <span className="block text-nova-text-dim">{ends(slot)}</span>}
                      {slot.venue && <span className="block text-nova-text-dim">{slot.venue}</span>}
                    </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}

      <Moments className="mt-16 sm:mt-24" title="What it feels like" lead="Dates can wait a minute. This is what we are all looking forward to." show={['lawn', 'core', 'cat', 'courtyard', 'session']} />
    </PageWrapper>
  )
}
