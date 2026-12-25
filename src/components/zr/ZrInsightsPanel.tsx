import { Bar, Tiles } from '@/components/ui/Insight'
import { BATCHES, zoneName } from '@/lib/zones'
import { highest, type ZrInsights } from '@/lib/zrInsights'

const zoneNames = (zones: string[]) => zones.map(zoneName).join(', ')

/** What all the lists add up to: how many students, from which zones, in which events. */
export function ZrInsightsPanel({ data }: { data: ZrInsights }) {
  const zoneMost = highest(data.zones, (z) => z.students), eventMost = highest(data.events, (e) => e.students)
  const batchMost = Math.max(...data.batches)
  const share = (n: number) => `${data.students ? Math.round((n / data.students) * 100) : 0}%`

  return (
    <section className="slab p-5 sm:p-6" aria-labelledby="insights">
      <h2 id="insights" className="font-display text-2xl">Participation</h2>
      <p className="mt-1 text-sm text-nova-text-dim">Everyone on the lists of the ZRs. Each student counts once, also when they are in two events or listed under two emails.</p>
      <Tiles items={[
        { label: 'Unique students', value: data.students },
        { label: 'In one event', value: data.one, note: share(data.one) },
        { label: 'In two events', value: data.two, note: share(data.two) },
        { label: 'In more than two', value: data.more, note: data.more ? 'Not allowed' : 'As it should be' },
      ]} />
      {data.students > 0 && (
        <ul className="mt-4 list-disc space-y-1 pl-5">
          <li><strong>Most students:</strong> {zoneNames(zoneMost.map((z) => z.zone))}, {zoneMost[0].students}</li>
          <li><strong>Biggest event:</strong> {eventMost.map((e) => e.title).join(', ')}, {eventMost[0].students} students</li>
          <li><strong>Biggest batch:</strong> {BATCHES.filter((_, i) => data.batches[i] === batchMost).join(', ')}, {batchMost} students ({share(batchMost)})</li>
          <li><strong>Signed up before:</strong> {data.signedUp} of the {data.students} had shown interest on the website or on an earlier list</li>
        </ul>
      )}
      {data.toCheck.length > 0 && (
        <div className="mt-4 rounded-md bg-amber-100 p-4 text-sm text-amber-900">
          <h3 className="font-bold">To check with the ZRs</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">{data.toCheck.map((t) => <li key={t} className="break-words">{t}</li>)}</ul>
        </div>
      )}

      <h3 className="mt-6 text-lg font-bold">By zone</h3>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">Unique students of each zone, by batch and number of events</caption>
          <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Zone</th><th scope="col" className="w-2/5">Students</th>{[...BATCHES, '1 event', '2 events'].map((h) => <th key={h} scope="col" className="px-2 text-right">{h}</th>)}</tr></thead>
          <tbody>{data.zones.map((z) => (
            <tr key={z.zone} className="border-b border-nova-ink/10">
              <th scope="row" className="py-2 pr-3 font-semibold">{zoneName(z.zone)}</th>
              <td><Bar value={z.students} most={zoneMost[0]?.students ?? 0} /></td>
              {[...z.batches, z.one, z.two].map((n, i) => <td key={i} className="px-2 text-right tabular-nums">{n}</td>)}
            </tr>
          ))}</tbody>
          <tfoot><tr><th scope="row" className="py-2">All zones</th><td><span className="inline-block w-8 text-right font-bold tabular-nums">{data.students}</span></td>{[...data.batches, data.one, data.two].map((n, i) => <td key={i} className="px-2 text-right font-bold tabular-nums">{n}</td>)}</tr></tfoot>
        </table>
      </div>

      <h3 className="mt-6 text-lg font-bold">By event</h3>
      <p className="text-sm text-nova-text-dim">A student in two events counts in both, so this adds up to more than {data.students}.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">Students and teams of each event</caption>
          <thead><tr className="border-b border-nova-ink/20"><th scope="col" className="py-2">Event</th><th scope="col" className="w-1/3">Students</th><th scope="col" className="px-2 text-right">Teams</th><th scope="col" className="pl-4">Most students from</th></tr></thead>
          <tbody>{data.events.map((e) => (
            <tr key={e.id} className="border-b border-nova-ink/10">
              <th scope="row" className="py-2 pr-3 font-semibold">{e.title}</th>
              <td><Bar value={e.students} most={eventMost[0]?.students ?? 0} /></td>
              <td className="px-2 text-right tabular-nums">{e.team ? e.teams : 'Solo'}</td>
              <td className="pl-4">{!e.top.length ? 'No list yet' : e.zones > 1 && e.top.length === e.zones ? 'Every zone the same' : e.top.length > 3 ? `${e.top.length} zones the same` : zoneNames(e.top)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  )
}
