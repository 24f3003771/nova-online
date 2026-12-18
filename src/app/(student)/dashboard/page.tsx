import { createClient, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { DEMO_EMAIL } from '@/lib/roster'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ChevronRight } from 'lucide-react'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { Moments } from '@/components/moments/Moments'
import { getLeaderboard } from '@/lib/leaderboard'
import { place } from '@/lib/ranks'
import { zoneName } from '@/lib/zones'
import { eventSpan, formatIST } from '@/lib/utils/dateUtils'

export const metadata: Metadata = { title: 'My page | Nova Online 2026' }

/** One line a day, to make someone smile on the way in. */
const lines = [
  'So happy you are here. The fest feels fuller already.',
  'Bring a friend along today. Good things are better shared.',
  'The lights are up, the music is ready, and so is your spot.',
  'Try something new this time. We will be cheering for you.',
  'Miles apart, one campus. Glad you made it home.',
  'Wear your brightest smile. It is that kind of day.',
  'Make a memory today that you will still talk about next year.',
]

export default async function DashboardPage() {
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/login')

  const email: string = isDemo() ? DEMO_EMAIL : user.email
  const [{ data: _userData }, _registrations, { data: _announcements }, board] = await Promise.all([
    db.from('users').select('*, user_roles(name, permissions_level)').eq('id', user.id).single(),
    // The events this student is on a ZR list for, soonest first. As JSON, so dates arrive as text.
    sql()`select jsonb_build_object('id', e.id, 'events', jsonb_build_object('title', v.title, 'event_date', v.event_date, 'end_date', v.end_date, 'start_time', v.start_time, 'end_time', v.end_time, 'venue', v.venue)) as row
      from public.entry_members m join public.entries e on e.id = m.entry_id join public.events v on v.id = e.event_id
      where m.email = lower(${email}) and v.is_active order by v.event_date nulls last, v.title`.then((rows) => rows.map((r) => r.row)).catch(() => []),
    db.from('announcements').select('*, users(full_name)').order('created_at', { ascending: false }).limit(3),
    getLeaderboard().catch((error) => { console.error('[leaderboard]', error.message); return null }),
  ])

  const me = _userData as any
  const total = _registrations.length
  const registrations = _registrations.slice(0, 3)
  const announcements = (_announcements as any[] | null) || []
  const myZone = board?.zones.find((zone) => zone.zone === me?.zone)
  const firstName = me?.full_name?.trim().split(/\s+/)[0]

  return (
    <PageWrapper title={firstName ? `Hello, ${firstName}` : 'Hello'} subtitle={lines[new Date().getDay()]}>
      {myZone && (
        <Link href={`/leaderboard#zone-${myZone.zone.toLowerCase().replace(/ /g, '-')}`} className="slab group mb-10 flex items-center justify-between gap-4 px-6 py-5 transition-all hover:bg-nova-bg">
          <span>
            <span className="block font-display text-2xl leading-tight group-hover:text-nova-primary sm:text-3xl">{zoneName(myZone.zone)}</span>
            <span className="text-nova-text-dim">{myZone.points > 0 ? `Your zone is ${place(myZone.place)} with ${myZone.points} points` : 'Your zone is at the start line. Win an event to send it ahead.'}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 font-bold text-nova-primary">Leaderboard <ChevronRight size={20} aria-hidden="true" /></span>
        </Link>
      )}

      <div className="grid items-start gap-10 lg:grid-cols-2">
        <section aria-labelledby="mine">
          <Heading id="mine" href="/dashboard/events" link="All events">My events</Heading>
          {registrations.length === 0 ? (
            <p className="slab p-6 leading-relaxed">
              Your Zonal Representative sends the names for each event. Once you are on a list, it shows up here. <Link href="/dashboard/events" className="font-bold text-nova-primary underline underline-offset-4">See what is on</Link>.
            </p>
          ) : (
            <ul className="slab divide-y divide-nova-ink/10">
              {registrations.map((reg) => (
                <li key={reg.id}>
                  <Link href="/dashboard/events?tab=my-events" className="group flex items-center justify-between gap-4 px-6 py-5 transition-all hover:bg-nova-bg">
                    <span>
                      <span className="block font-display text-2xl leading-tight group-hover:text-nova-primary">{reg.events?.title}</span>
                      <span className="text-sm font-medium text-nova-text-dim">{[eventSpan(reg.events ?? {}), reg.events?.venue].filter(Boolean).join(', ') || 'Date to be announced'}</span>
                    </span>
                    <ChevronRight size={20} className="shrink-0 text-nova-primary" aria-hidden="true" />
                  </Link>
                </li>
              ))}
              {(total || 0) > registrations.length && (
                <li><Link href="/dashboard/events?tab=my-events" className="block px-6 py-4 font-bold text-nova-primary hover:underline">See all {total}</Link></li>
              )}
            </ul>
          )}
        </section>

        <section aria-labelledby="news">
          <Heading id="news" href="/dashboard/announcements" link="All updates">Notice board</Heading>
          {announcements.length === 0 ? (
            <p className="slab p-6 leading-relaxed">No notices yet. When something changes, you will read it here first.</p>
          ) : (
            <ul className="slab divide-y divide-nova-ink/10">
              {announcements.map((note) => (
                <li key={note.id} className="px-6 py-5">
                  <h3 className="text-lg font-bold">{note.title}</h3>
                  <p className="mt-1 line-clamp-2 leading-relaxed text-nova-text-dim">{note.body}</p>
                  <p className="mt-2 text-sm text-nova-muted">{formatIST(note.created_at, 'd MMM, h:mm a')}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Moments className="mt-16 sm:mt-24" title="Remember this?" lead="A few favourites from our days on campus. The next ones could have you in them." show={['courtyard', 'cat', 'lawn', 'cafe', 'auditorium']} />
    </PageWrapper>
  )
}

function Heading({ id, href, link, children }: { id: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 id={id} className="font-display text-3xl sm:text-4xl">{children}</h2>
      <Link href={href} className="shrink-0 font-bold text-nova-primary hover:underline">{link}</Link>
    </div>
  )
}
