import Link from 'next/link'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { Moments } from '@/components/moments/Moments'
import { EventPoster } from '@/components/events/EventPoster'
import { Ceremony } from './Ceremony'
import { festDays, type Item } from '@/lib/schedule'
import { clock } from '@/lib/utils/dateUtils'
import './timeline.css'

const part = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { ...options, timeZone: 'UTC' })

function Time({ item: { start, end } }: { item: Item }) {
  if (!start) return <p className="fest-time">{end ? <>until <strong className="inline sm:block">{clock(end)}</strong></> : <strong>All day</strong>}</p>
  return <p className="fest-time"><strong className="inline sm:block">{clock(start)}</strong>{end ? ` to ${clock(end)}` : ' onwards'}</p>
}

function Body({ item }: { item: Item }) {
  const href = item.eventId && `/dashboard/events?eventId=${item.eventId}`
  if (item.kind === 'ceremony') return <Ceremony which={item.key} title={item.title} />
  if (item.kind === 'intro') return <h3 className="fest-plain">{item.title}</h3>
  const inside = (
    <>
      <EventPoster title={item.title} category={item.category} decorative />
      <div>
        <h3>{item.title}</h3>
        {item.note && <p>{item.note}</p>}
        {href && <span className="fest-open">Take part</span>}
      </div>
    </>
  )
  return href ? <Link href={href} className="fest-card">{inside}</Link> : <div className="fest-card">{inside}</div>
}

/** The whole fest, day by day: src/lib/schedule.ts puts it together. */
export async function TimelineView({ showRegisterButton = true }: { showRegisterButton?: boolean }) {
  const days = await festDays()

  return (
    <PageWrapper title="Timeline" subtitle="Four days, one long celebration. All times are in IST.">
      <div className="fest-days">
        {days.map(({ date, items }, i) => (
          <section key={date} className="fest-day" aria-labelledby={`day-${date}`}>
            <header className="fest-date">
              <b aria-hidden="true">{part(date, { day: 'numeric' })}</b>
              <div>
                <h2 id={`day-${date}`}>{part(date, { weekday: 'long' })}</h2>
                <p>Day {i + 1}, {part(date, { day: 'numeric', month: 'long' })}</p>
              </div>
            </header>
            <ol className="fest-list">
              {items.map((item) => <li key={item.key} className="fest-item"><Time item={item} /><Body item={item} /></li>)}
            </ol>
          </section>
        ))}
      </div>
      {showRegisterButton && <p className="mt-16 text-center"><Link href="/register" className="nova-btn-primary">Register now</Link></p>}

      <Moments className="mt-16 sm:mt-24" title="What it feels like" lead="Dates can wait a minute. This is what we are all looking forward to." show={['lawn', 'core', 'cat', 'courtyard', 'session']} />
    </PageWrapper>
  )
}
