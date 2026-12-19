'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Crown } from 'lucide-react'
import { chooseLineup } from '@/actions/lineup'
import { LineupForm } from '@/components/LineupForm'
import { canFillEleven, ELEVEN, ELEVEN_OVERSEAS, type Lineup, type LineupPick as Pick } from '@/lib/control/auction'

/** Shown to a team of the IPL Auction once the bidding is closed. Never shows a rating. */
export function LineupPick({ pick }: { pick: Pick }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, start] = useTransition()
  const name = (id: string | null) => pick.squad.find((p) => p.id === id)?.name ?? '—'

  const save = (lineup: Lineup) => {
    const players = lineup.eleven.map(name).join(', ')
    if (!confirm(`Playing 11: ${players}\n\nCaptain: ${name(lineup.captain)}\nVice captain: ${name(lineup.vice)}\n\nYou can choose only once. Is this right?`)) return
    setError('')
    start(async () => {
      const { error: message } = await chooseLineup(lineup).catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) setError(message)
      router.refresh()
    })
  }

  return (
    <section className="slab mb-8 p-5 sm:p-6" aria-label="IPL Auction playing 11">
      <h2 className="flex items-center gap-2 font-display text-3xl"><Crown size={24} className="text-amber-500" /> {pick.team}: your playing 11</h2>
      {pick.chosenBy ? (
        <>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
            {pick.squad.filter((p) => p.playing).map((p) => (
              <li key={p.id} className="py-1"><strong>{p.name}</strong>{p.id === pick.captain ? ' (captain)' : p.id === pick.vice ? ' (vice captain)' : ''}</li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-nova-text-dim">Chosen by {pick.chosenBy}. It is locked now.</p>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-nova-text-dim">The bidding is closed. Only your playing 11 counts for the result: the captain’s rating 2 times and the vice captain’s 1.5 times. It can have at most {ELEVEN_OVERSEAS} overseas players. You can choose only once.</p>
          {pick.squad.length < ELEVEN ? <p className="mt-4 font-semibold">Your team has {pick.squad.length} players, so it cannot name a playing 11.</p>
            : !canFillEleven(pick.squad) ? <p className="mt-4 font-semibold">Your team has too many overseas players to fill a playing 11. Ask the event heads.</p>
            : !pick.mayChoose ? <p className="mt-4 font-semibold">Your team leader, {pick.leader}, chooses for the team.</p>
              : <LineupForm squad={pick.squad} captain={null} vice={null} busy={busy} button="Lock it in" onSave={save} />}
        </>
      )}
      {error && <p role="alert" className="mt-4 rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{error}</p>}
    </section>
  )
}
