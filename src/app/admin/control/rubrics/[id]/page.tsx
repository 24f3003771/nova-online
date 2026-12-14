import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Marking } from '@/components/control/Marking'
import { canApproveResult, canEditRubrics, canKeepJudges } from '@/lib/control/access'
import { loadControl, sectionsFor } from '@/lib/control/data'
import { criteriaFrom, notReady, rank } from '@/lib/control/marking'
import { candidates, loadMarking, type Marking as Marks } from '@/lib/control/markingData'

/** The marking of one event, from the judges' links to the approved result. */
export default async function MarkingPage({ params }: { params: { id: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  if (!canKeepJudges(control.access)) redirect('/admin/control')
  const event = control.events.find((e) => e.id === params.id)
  if (!event) notFound()

  const empty: Marks = { round: null, entries: [], judges: control.judges.filter((j) => j.event_id === event.id && j.status === 'confirmed').map((j) => ({ judgeId: j.id, judge: j.full_name, submitted: false, rows: {} })) }
  const [sections, { round, entries, judges }] = await Promise.all([sectionsFor(control, event.id), control.demo ? empty : loadMarking(event.id)])
  const rubric = sections.find((s) => s.key === 'judging')!
  const { list } = round || control.demo ? { list: [] } : await candidates(event.id)
  const criteria = round?.criteria ?? criteriaFrom(rubric.body)
  const ranked = round ? rank(round.criteria, entries, judges) : []

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/control/rubrics" className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-nova-primary"><ArrowLeft size={16} aria-hidden="true" /> Rubrics</Link>
        <h2 className="font-display text-3xl">Marking: {event.title}</h2>
      </div>
      <Marking
        event={{ id: event.id, title: event.title, places: event.rank_points.length, needed: event.judges_needed }} rubricReady={rubric.status === 'ready'} criteria={criteria}
        round={round && { status: round.status, version: round.version, updated_by: round.updated_by }}
        teams={list.map(({ id, name, members }) => ({ id, name, members }))} ranked={ranked}
        judges={judges.map((j) => ({ id: j.judgeId, name: j.judge, submitted: j.submitted, done: Object.values(j.rows).filter((r) => r.complete).length }))}
        problem={round?.status === 'open' ? notReady(ranked, judges, event.rank_points.length) : null}
        marks={judges.map((j) => ({ judge: j.judge, submitted: j.submitted, rows: j.rows }))}
        canRun={canEditRubrics(control.access)} canApprove={canApproveResult(control.access)} />
    </div>
  )
}
