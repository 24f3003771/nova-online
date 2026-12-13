'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { getWinnersForm, saveWinners, type Entrant } from '@/actions/winners'
import { rankName } from '@/lib/ranks'
import { zoneName, zoneOptions } from '@/lib/zones'
import type { EventRow } from '@/lib/neon/types'

type Pick = { entrant: string; zone: string; name?: string }

/** One line per rank: who took it, and which zone gets the points. */
export function WinnersForm({ event, onClose }: { event: EventRow; onClose: () => void }) {
  const router = useRouter()
  const isTeam = event.participation_type === 'team'
  const [entrants, setEntrants] = useState<Entrant[] | null>(null)
  const [picks, setPicks] = useState<Pick[]>(() => event.rank_points.map(() => ({ entrant: '', zone: '' })))
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let gone = false
    getWinnersForm(event.id).catch(() => ({ error: 'Could not load the teams. Check your connection and open this again.' })).then((answer) => {
      if (gone) return
      if ('error' in answer) { setError(answer.error); return }
      setEntrants(answer.entrants)
      setPicks(event.rank_points.map((_, i) => answer.picks.find((p) => p.rank === i + 1) ?? { entrant: '', zone: '' }))
    })
    return () => { gone = true }
  }, [event])

  const change = (index: number, pick: Pick) => { setError(null); setPicks((all) => all.map((old, i) => (i === index ? pick : old))) }

  const save = async () => {
    const chosen = picks.map((pick, i) => ({ rank: i + 1, entrant: pick.entrant, zone: pick.zone })).filter((pick) => pick.entrant)
    const noZone = chosen.find((pick) => !pick.zone)
    if (noZone) { setError(`Choose a zone for the ${rankName(noZone.rank).toLowerCase()}`); return }
    setSaving(true)
    const answer = await saveWinners(event.id, chosen).catch(() => ({ error: 'Could not save the winners. Check your connection and try again.' }))
    setSaving(false)
    if (answer.error) { setError(answer.error); return }
    onClose()
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <p role="alert" className="rounded-md bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">{error}</p>}
      {!entrants ? !error && <p className="text-nova-muted">Loading who took part</p> : (
        <>
          {entrants.length === 0 && picks.every((p) => !p.entrant)
            ? <p className="leading-relaxed">No {isTeam ? 'team' : 'one'} has registered for this event yet. Winners are picked from the people who registered.</p>
            : (
              <ol className="divide-y divide-nova-ink/10">
                {picks.map((pick, i) => {
                  const chosen = entrants.find((e) => e.id === pick.entrant)
                  const label = rankName(i + 1)
                  return (
                    <li key={i} className="py-5 first:pt-0 last:pb-0">
                      <p className="mb-3 flex items-baseline justify-between gap-4">
                        <span className="font-display text-2xl">{label}</span>
                        <span className="font-bold text-nova-primary">{event.rank_points[i]} points</span>
                      </p>
                      <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
                        <Select
                          label={isTeam ? 'Team' : 'Person'} id={`winner-${i}`} aria-label={`${label}: ${isTeam ? 'team' : 'person'}`} value={pick.entrant}
                          onChange={(e) => {
                            const next = entrants.find((x) => x.id === e.target.value)
                            change(i, { entrant: e.target.value, zone: next?.zone ?? '', name: next?.name })
                          }}
                          options={[
                            { value: '', label: 'Not decided' },
                            ...(pick.entrant === 'keep' ? [{ value: 'keep', label: `${pick.name} (no longer registered)` }] : []),
                            ...entrants
                              .filter((e) => e.id === pick.entrant || !picks.some((p) => p.entrant === e.id))
                              .map((e) => ({ value: e.id, label: [e.name, e.batch].filter(Boolean).join(', ') })),
                          ]}
                        />
                        <Select label="Points go to" id={`zone-${i}`} aria-label={`${label}: zone`} value={pick.zone} disabled={!pick.entrant} onChange={(e) => change(i, { ...pick, zone: e.target.value })} options={[{ value: '', label: 'Choose a zone' }, ...zoneOptions.slice(1)]} />
                      </div>
                      {chosen && (chosen.members.length > 0 || chosen.zones.length !== 1) && (
                        <p className="mt-2 text-sm leading-relaxed text-nova-text-dim">
                          {chosen.members.length > 0 && `${chosen.members.join(', ')}. `}
                          {chosen.zones.length > 1 && <strong className="text-nova-warning">This team is from {chosen.zones.map(zoneName).join(' and ')}, so check the zone.</strong>}
                          {chosen.zones.length === 0 && <strong className="text-nova-warning">No zone on their profile, so choose one.</strong>}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          <div className="flex gap-3 border-t border-nova-ink/10 pt-5">
            <Button variant="ghost" fullWidth onClick={onClose}>Cancel</Button>
            <Button fullWidth loading={saving} onClick={save}>Save winners</Button>
          </div>
        </>
      )}
    </div>
  )
}
