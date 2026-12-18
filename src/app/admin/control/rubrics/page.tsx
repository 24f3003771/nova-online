import { redirect } from 'next/navigation'
import { JudgeSheet } from '@/components/control/JudgeSheet'
import { EventDocument } from '@/components/control/EventDocument'
import { PointMatrix } from '@/components/control/PointMatrix'
import { canEditRubrics, canKeepJudges, canSeeRubrics } from '@/lib/control/access'
import { loadControl, sectionsFor } from '@/lib/control/data'

/** How every event is won, in one place. The same text as the Judging and Points sections of each event. */
export default async function RubricsPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  if (!canSeeRubrics(control.access)) redirect('/admin/control')
  const rows = await Promise.all(control.events.map(async (event) => ({ event, sections: await sectionsFor(control, event.id) })))

  return (
    <div className="flex flex-col gap-6">
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Point matrix</h2>
        <p className="mb-3 text-sm text-nova-text-dim">These points go to the leaderboard.</p>
        <PointMatrix canEdit={canEditRubrics(control.access)} rows={rows.filter(({ event }) => (event.rank_points ?? []).length > 0).map(({ event, sections }) => ({
          eventId: event.id, title: event.title, version: sections.find((s) => s.key === 'points')!.version, points: [0, 1, 2].map((i) => String(event.rank_points[i] ?? '')),
        }))} />
      </section>
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">How each event is judged</h2>
        <p className="mb-3 text-sm text-nova-text-dim">Press an event to see its rubric.</p>
        {rows.map(({ event, sections }) => <EventDocument key={event.id} single eventId={event.id} title={event.title} sections={sections.filter((s) => s.key === 'judging')} />)}
      </section>
      {canKeepJudges(control.access) && (
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">Outside judges</h2>
          <JudgeSheet judges={control.judges} events={control.events.map(({ id, title, judges_needed }) => ({ id, title, needed: judges_needed }))} />
        </section>
      )}
    </div>
  )
}
