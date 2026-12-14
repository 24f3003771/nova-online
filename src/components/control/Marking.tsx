'use client'

import { useState, useTransition } from 'react'
import { Check, Download, Link2 } from 'lucide-react'
import { approveResult, cancelMarking, judgeLink, lockResult, reopenJudge, startMarking, unlockResult, withdrawResult } from '@/actions/marking'
import { Button } from '@/components/ui/Button'
import { csv, entryCode, type Criterion, type JudgeMarks, type Ranked } from '@/lib/control/marking'

type Props = {
  event: { id: string; title: string; places: number; needed: number }
  rubricReady: boolean
  criteria: Criterion[] | null
  round: { status: 'open' | 'locked' | 'approved'; version: number; updated_by: string | null } | null
  teams: { id: string; name: string; members: string[] }[]
  ranked: Ranked[]
  judges: { id: string; name: string; submitted: boolean; done: number }[]
  marks: Pick<JudgeMarks, 'judge' | 'submitted' | 'rows'>[]
  problem: string | null
  canRun: boolean
  canApprove: boolean
}
const round2 = (value: number | null) => (value === null ? '' : String(Math.round(value * 100) / 100))

function download(name: string, rows: (string | number | null)[][]) {
  const url = URL.createObjectURL(new Blob([csv(rows)], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name.replace(/[^\w -]/g, '')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Marking({ event, rubricReady, criteria, round, teams, ranked, judges, marks, problem, canRun, canApprove }: Props) {
  const [chosen, setChosen] = useState<string[]>(teams.map((t) => t.id))
  const [error, setError] = useState('')
  const [link, setLink] = useState<{ id: string; url: string; copied: boolean } | null>(null)
  const [busy, startTransition] = useTransition()
  const act = (step: () => Promise<{ error?: string }>, ask?: string) => {
    if (ask && !window.confirm(ask)) return
    setError('')
    startTransition(async () => {
      const { error: message } = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) setError(message)
    })
  }
  const copy = (id: string) => act(async () => {
    const { error: message, path } = await judgeLink(event.id, id)
    if (message || !path) return { error: message }
    const url = window.location.origin + path
    const copied = await navigator.clipboard.writeText(url).then(() => true, () => false)
    setLink({ id, url, copied })
    return {}
  })

  const entries = [...ranked].sort((a, b) => a.entry.number - b.entry.number)
  const blank = () => download(`${event.title} blank score sheet`, [
    ['Judge', ''], [], ['Entry', 'Team', 'Members', ...(criteria ?? []).map(([name, max]) => `${name} (out of ${max})`), 'Total', 'I know this team (yes or no)'],
    ...entries.map(({ entry }) => [entryCode(entry.number), entry.name, entry.members.join(', '), ...(criteria ?? []).map(() => ''), '', '']),
  ])
  const result = () => download(`${event.title} result`, [
    ['Place', 'Entry', 'Team', 'Members', ...marks.map((m) => `${m.judge} total`), 'Average'],
    ...ranked.map((r) => [r.average === null ? '' : r.place, entryCode(r.entry.number), r.entry.name, r.entry.members.join(', '), ...r.totals.map((t) => (t === 'knows' ? 'Knows the team' : t ?? '')), round2(r.average)]),
    [], ['Every mark'], ['Entry', 'Team', 'Judge', ...(criteria ?? []).map(([name, max]) => `${name} (out of ${max})`)],
    ...entries.flatMap(({ entry }) => marks.filter((m) => m.submitted && m.rows[entry.id]).map((m) => [entryCode(entry.number), entry.name, m.judge, ...(m.rows[entry.id].knows ? ['Knows the team'] : m.rows[entry.id].marks)])),
  ])
  const steps = [['Rubric is ready', rubricReady || !!round], ['Marking is open', !!round], ['All judges have sent their marks', judges.length > 0 && judges.every((j) => j.submitted)], ['Result is locked', !!round && round.status !== 'open'], ['Result is approved', round?.status === 'approved']] as const

  return (
    <div className="flex flex-col gap-6">
      {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-red-800">{error}</p>}
      <ol className="slab grid gap-2 p-5 sm:grid-cols-5">
        {steps.map(([name, done], i) => (
          <li key={name} className="flex items-center gap-2 text-sm font-semibold">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${done ? 'bg-emerald-700 text-white' : 'bg-nova-ink/10'}`}>{done ? <Check size={15} aria-label="Done" /> : i + 1}</span>{name}
          </li>
        ))}
      </ol>

      <section className="slab p-5 sm:p-6">
        <h3 className="font-display text-2xl">Judges</h3>
        <p className="text-sm text-nova-text-dim">Copy each judge’s own link and send it on WhatsApp or email. They need no login.{judges.length < event.needed && ` This event needs ${event.needed}, and ${judges.length} ${judges.length === 1 ? 'has' : 'have'} confirmed.`}</p>
        <ul className="mt-2 divide-y divide-nova-ink/10">
          {judges.map((judge) => (
            <li key={judge.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-[150px] flex-1"><p className="break-words font-semibold">{judge.name}</p>{round && <p className="text-sm text-nova-text-dim">{judge.submitted ? 'Marks are sent' : judge.done ? `${judge.done} of ${ranked.length} teams marked` : 'Has not started'}</p>}</div>
              {canRun && round?.status === 'open' && judge.submitted && <Button size="sm" variant="ghost" className="min-h-[44px]" disabled={busy} onClick={() => act(() => reopenJudge(event.id, judge.id), `Let ${judge.name} change their marks? They have to send them again.`)}>Let them change</Button>}
              {canRun && <Button size="sm" variant="outline" className="min-h-[44px]" icon={<Link2 size={15} />} disabled={busy} aria-label={`Copy the link for ${judge.name}`} onClick={() => copy(judge.id)}>Copy link</Button>}
              {link?.id === judge.id && <p role="status" className="w-full text-sm">{link.copied ? 'Copied. ' : 'Copy this: '}<span className="select-all break-all">{link.url}</span></p>}
            </li>
          ))}
        </ul>
        {!judges.length && <p className="mt-2">No judge has confirmed yet. Set a judge to Confirmed on the Rubrics page first.</p>}
      </section>

      {!round ? (
        <section className="slab p-5 sm:p-6">
          <h3 className="font-display text-2xl">Teams to judge</h3>
          {!rubricReady && <p className="mt-1">Mark the rubric of this event ready first, on the Rubrics page.</p>}
          {rubricReady && !criteria && <p role="alert" className="mt-1 text-red-800">The marks in the rubric’s table do not add up. Correct it first.</p>}
          {!teams.length ? <p className="mt-1">Nobody has registered for this event yet.</p> : (
            <>
              <p className="text-sm text-nova-text-dim">Untick a team that did not hand in its work. After you start, the rubric and this list cannot change.</p>
              <ul className="mt-2 divide-y divide-nova-ink/10">
                {teams.map((team) => (
                  <li key={team.id}><label className="flex min-h-[48px] items-center gap-3 py-2">
                    <input type="checkbox" disabled={!canRun} checked={chosen.includes(team.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, team.id] : chosen.filter((id) => id !== team.id))} className="h-5 w-5 accent-nova-primary" />
                    <span><strong>{team.name}</strong>{team.members.length > 0 && <span className="block text-sm text-nova-text-dim">{team.members.join(', ')}</span>}</span>
                  </label></li>
                ))}
              </ul>
              {canRun && <Button className="mt-4" loading={busy} disabled={!rubricReady || !criteria || !chosen.length} onClick={() => act(() => startMarking(event.id, chosen), `Open marking for ${chosen.length} ${chosen.length === 1 ? 'team' : 'teams'}?`)}>Open marking</Button>}
            </>
          )}
        </section>
      ) : (
        <section className="slab p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="flex-1 font-display text-2xl">Result</h3>
            <Button size="sm" variant="outline" className="min-h-[44px]" icon={<Download size={15} />} onClick={blank}>Blank sheet</Button>
            <Button size="sm" variant="outline" className="min-h-[44px]" icon={<Download size={15} />} onClick={result}>Result (Excel)</Button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead><tr className="border-b-2 border-nova-ink/10"><th className="py-2 pr-3">Place</th><th className="py-2 pr-3">Team</th>{judges.map((j) => <th key={j.id} className="px-2 py-2 text-center">{j.name}</th>)}<th className="py-2 pl-2 text-right">Average</th></tr></thead>
              <tbody className="divide-y divide-nova-ink/10">
                {ranked.map((r) => (
                  <tr key={r.entry.id} className={r.average !== null && r.place <= event.places ? 'font-semibold' : ''}>
                    <td className="py-2.5 pr-3">{r.average === null ? '–' : r.place}</td><td className="py-2.5 pr-3">{entryCode(r.entry.number)} · {r.entry.name}</td>
                    {r.totals.map((t, i) => <td key={i} className="px-2 py-2.5 text-center font-normal">{t === 'knows' ? 'Knows them' : t ?? '–'}</td>)}<td className="py-2.5 pl-2 text-right">{round2(r.average) || '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4">
            {round.status === 'open' ? (problem ?? 'Everyone has sent their marks. Check the table, then lock it.')
              : round.status === 'locked' ? 'Locked. The President or the Vice President has to approve it before it reaches the leaderboard.'
                : `Approved by ${round.updated_by}. The points are on the leaderboard.`}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            {canRun && round.status === 'open' && <Button loading={busy} disabled={!!problem} onClick={() => act(() => lockResult(event.id, round.version), 'Lock this result? The judges cannot change their marks after that.')}>Lock result</Button>}
            {canRun && round.status === 'open' && marks.every((m) => !Object.keys(m.rows).length) && <Button variant="ghost" disabled={busy} onClick={() => act(() => cancelMarking(event.id, round.version), 'Close marking and choose the teams again?')}>Start over</Button>}
            {canRun && round.status === 'locked' && <Button variant="outline" disabled={busy} onClick={() => act(() => unlockResult(event.id, round.version), 'Open the marking again?')}>Unlock</Button>}
            {canApprove && round.status === 'locked' && <Button loading={busy} onClick={() => act(() => approveResult(event.id, round.version), 'Approve this result? The winners go on the public leaderboard now.')}>Approve result</Button>}
            {canApprove && round.status === 'approved' && <Button variant="outline" disabled={busy} onClick={() => act(() => withdrawResult(event.id, round.version), 'Take these winners off the leaderboard?')}>Take back</Button>}
          </div>
        </section>
      )}
    </div>
  )
}
