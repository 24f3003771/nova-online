import { createAdminClient } from '@/lib/neon/server'
import { caseTimes } from '@/lib/eventCase'
import { orKeepLastPage } from '@/lib/keptPage'
import { groupTracks, trackName } from '@/lib/tracks'
import { formatIST } from '@/lib/utils/dateUtils'

/** One line of the fest programme. `event` is something to take part in; the rest you just turn up for. */
export type Item = {
  key: string
  kind: 'event' | 'ceremony' | 'intro' | 'running'
  title: string
  date: string
  start: string | null
  end: string | null
  note?: string | null
  category?: string | null
  /** Set only while the event is open on the site */
  eventId?: string
}

/** Parts of the programme that nobody registers for, so they are not under Admin > Events. */
const EXTRAS: Item[] = [
  { key: 'opening', kind: 'ceremony', title: 'Opening ceremony', date: '2026-12-26', start: '13:00', end: '13:30' },
  { key: 'intro-build', kind: 'intro', title: 'Intro to Big Bull', date: '2026-12-26', start: '15:15', end: '17:30' },
  { key: 'intro-ads', kind: 'intro', title: 'Intro to Ad War', date: '2026-12-28', start: '15:00', end: '15:20' },
  { key: 'closing', kind: 'ceremony', title: 'Closing ceremony', date: '2026-12-29', start: '20:30', end: '22:00' },
]

/** Names people also know an event by */
const ALSO: Record<string, string> = { "Director's Cut": 'Video editing' }

type Row = { id: string; title: string; event_date: string | null; end_date: string | null; start_time: string | null; end_time: string | null; venue: string | null; is_active: boolean; categories: { title: string } | null }

const nextDay = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 864e5).toISOString().slice(0, 10)

/** The whole programme by day. Times come from Admin > Events, also for events that are not open yet: those have no link. */
export async function festDays(): Promise<{ date: string; items: Item[] }[]> {
  // Only the columns below leave the server: the access rules would hide events that are not open yet.
  const [{ data, error }, cases] = await Promise.all([
    (await createAdminClient()).from('events').select('id, title, event_date, end_date, start_time, end_time, venue, is_active, categories(title)'),
    caseTimes().catch((error): Record<string, string> => orKeepLastPage(error, {})),
  ])
  if (error) orKeepLastPage(error, null)
  const items = [...EXTRAS]
  for (const e of (data as Row[] | null) ?? []) {
    if (cases[e.id]) items.push({ key: `case-${e.id}`, kind: 'event', title: e.title, note: 'The case goes live here on the website', category: e.categories?.title, eventId: e.id, date: formatIST(cases[e.id], 'yyyy-MM-dd'), start: formatIST(cases[e.id], 'HH:mm'), end: null })
    if (!e.event_date) continue
    const shared = { title: e.title, note: ALSO[e.title] ?? e.venue, category: e.categories?.title, eventId: e.is_active ? e.id : undefined }
    if (!e.end_date) { items.push({ ...shared, key: e.id, kind: 'event', date: e.event_date, start: e.start_time, end: e.end_time }); continue }
    for (let date = e.event_date; date <= e.end_date; date = nextDay(date)) {
      items.push({ ...shared, key: `${e.id}-${date}`, kind: 'running', date, start: date === e.event_date ? e.start_time : null, end: date === e.end_date ? e.end_time : null })
    }
  }
  // A running event leads its day: it is on before anything else starts
  const order = (i: Item) => (i.kind === 'running' ? `-${i.start ?? ''}` : i.start ?? '99')
  const dates = Array.from(new Set(items.map((i) => i.date))).sort()
  return dates.map((date) => {
    const day = items.filter((i) => i.date === date).sort((a, b) => order(a).localeCompare(order(b)) || a.title.localeCompare(b.title))
    // Competitions that belong together are one line of the programme
    return { date, items: groupTracks(day).map(({ title, tracks }) => (tracks.length === 1 ? tracks[0]
      : { ...tracks[0], title, note: `Two case competitions: ${tracks.map((t) => trackName(t.title)).join(' and ')}`, eventId: tracks.find((t) => t.eventId)?.eventId })) }
  })
}
