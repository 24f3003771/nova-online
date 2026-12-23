import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { AutoRickshaw, CampusCat } from '@/components/campus/SceneArt'
import { ALL_EVENT_BONUS, getLeaderboard, type EventScore, type ZoneScore } from '@/lib/leaderboard'
import { orKeepLastPage } from '@/lib/keptPage'
import { place, rankName, sum } from '@/lib/ranks'
import { zoneName } from '@/lib/zones'
import { eventWhen } from '@/lib/utils/dateUtils'
import { pageMeta } from '@/lib/site'
import './leaderboard.css'

export const metadata = pageMeta('/leaderboard', 'Zone Leaderboard | Nova Online 2026, IIM Bangalore',
  'Which zone is leading Nova Online 2026, the IIM Bangalore BBA DBE fest, and which event, team or student brought home every point.')

// Made again at most once a minute, for everyone (see lib/keptPage). It must not read cookies.
export const dynamic = 'force-static'
export const revalidate = 60

const anchor = (zone: string) => `zone-${zone.toLowerCase().replace(/ /g, '-')}`

export default async function LeaderboardPage() {
  const board = await getLeaderboard().catch((error) => orKeepLastPage(error, null))

  return (
    <PageWrapper title="Leaderboard" subtitle="Eight zones, one road. Every batch drives its zone forward together.">
      {!board ? (
        <p className="slab p-6 text-lg">The scores could not be loaded. Please reload the page in a moment.</p>
      ) : (
        <>
          <section aria-labelledby="zones">
            <h2 id="zones" className="font-display text-3xl sm:text-4xl">Zones</h2>
            <p className="mb-2 mt-2 max-w-[62ch] text-lg leading-relaxed">
              {board.zones[0].points === 0
                ? 'Everyone is at the start line. The first event win sends a zone on its way.'
                : 'Open a zone to see where each of its points came from, and who won them.'}
            </p>
            <p className="mb-6 max-w-[62ch] leading-relaxed text-nova-text-dim">
              A zone that takes part in every event with points gets {ALL_EVENT_BONUS} more. Zones level on points are split by the Zone Participation Share: how many of all the students taking part are from that zone.
            </p>
            <ol className="slab divide-y divide-nova-ink/10">
              {board.zones.map((zone) => <Lane key={zone.zone} zone={zone} best={board.zones[0].points} />)}
            </ol>
          </section>

          <section aria-labelledby="events" className="mt-16 sm:mt-20">
            <h2 id="events" className="font-display text-3xl sm:text-4xl">Points by event</h2>
            {board.events.length === 0 ? (
              <p className="slab mt-6 p-6 text-lg leading-relaxed">Events and the points they carry will appear here as soon as they are announced.</p>
            ) : (
              <ul className="mt-6 grid items-start gap-6 md:grid-cols-2">
                {board.events.map((event) => <EventCard key={event.id} event={event} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </PageWrapper>
  )
}

function Lane({ zone, best }: { zone: ZoneScore; best: number }) {
  const leads = best > 0 && zone.points === best
  return (
    <li id={anchor(zone.zone)} className="lane">
      <details open={leads}>
        <summary>
          <span className="lane-place">{zone.points > 0 && place(zone.place)}</span>
          <span className="lane-name">{zoneName(zone.zone)}</span>
          <span className="lane-points"><strong>{zone.points}</strong> <span className="lane-unit">{zone.points === 1 ? 'point' : 'points'}</span></span>
          <ChevronDown size={20} className="lane-arrow" aria-hidden="true" />
          <span className="lane-road" aria-hidden="true">
            <span className="lane-drive" style={{ ['--at' as string]: `${best > 0 ? (zone.points / best) * 100 : 0}%` }}>
              <span className="lane-auto">{leads && <span className="lane-cat"><CampusCat /></span>}<AutoRickshaw /></span>
            </span>
          </span>
        </summary>
        {zone.wins.length === 0 && !zone.bonus ? (
          <p className="px-5 pb-6 text-nova-text-dim sm:px-7">No points yet. The next win could be yours.</p>
        ) : (
          <ul className="mx-5 mb-6 divide-y divide-nova-ink/10 rounded-md bg-nova-bg px-4 sm:mx-7 sm:px-5">
            {zone.bonus > 0 && (
              <li className="flex items-start justify-between gap-4 py-3.5">
                <span className="min-w-0">
                  <strong className="break-words text-lg leading-snug">All-event bonus</strong>
                  <span className="block leading-relaxed text-nova-text-dim">The zone takes part in every event that carries points</span>
                </span>
                <span className="shrink-0 font-display text-2xl text-nova-primary">+{zone.bonus}</span>
              </li>
            )}
            {zone.wins.map((win) => (
              <li key={`${win.eventId}-${win.rank}`} className="flex items-start justify-between gap-4 py-3.5">
                <span className="min-w-0">
                  <strong className="break-words text-lg leading-snug">{win.name}</strong>
                  <span className="block leading-relaxed text-nova-text-dim">
                    {rankName(win.rank)} in <a href={`#event-${win.eventId}`} className="font-semibold text-nova-primary underline underline-offset-4">{win.eventTitle}</a>
                  </span>
                  <span className="block text-sm text-nova-muted">{[win.isTeam ? 'Team' : 'Individual', win.batch].filter(Boolean).join(', ')}</span>
                </span>
                <span className="shrink-0 font-display text-2xl text-nova-primary">+{win.points}</span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </li>
  )
}

function EventCard({ event }: { event: EventScore }) {
  return (
    <li id={`event-${event.id}`} className="slab event-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h3 className="min-w-0 break-words font-display text-2xl leading-tight">{event.title}</h3>
        <span className="shrink-0 font-bold">{sum(event.rankPoints)} points</span>
      </div>
      <p className="mt-1 text-sm font-medium text-nova-text-dim">{[event.isTeam ? 'Team event' : 'Individual event', event.category, eventWhen(event.date)].filter(Boolean).join(', ')}</p>
      <ol className="mt-4 divide-y divide-nova-ink/10 border-t border-nova-ink/10">
        {event.rankPoints.map((points, i) => {
          const win = event.wins.find((w) => w.rank === i + 1)
          return (
            <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4 py-3">
              <span className="text-sm font-medium text-nova-text-dim">{rankName(i + 1)}</span>
              <span className="row-span-2 self-center font-bold text-nova-primary">{points}</span>
              {win
                ? <span className="min-w-0 break-words"><strong>{win.name}</strong> for <a href={`#${anchor(win.zone)}`} className="font-semibold underline underline-offset-4 hover:text-nova-primary">{zoneName(win.zone)}</a></span>
                : <span className="text-nova-muted">Not decided yet</span>}
            </li>
          )
        })}
      </ol>
      {event.isActive && <Link href={`/events?eventId=${event.id}`} className="mt-3 inline-block font-bold text-nova-primary hover:underline">See the event</Link>}
    </li>
  )
}
