'use client'

import { useState } from 'react'
import { Button, cn } from '@/components/ui/Button'
import { ELEVEN, ELEVEN_OVERSEAS, type Lineup } from '@/lib/control/auction'

type One = { id: string; name: string; role: string; overseas: boolean; playing: boolean }

/** Tick 11 players, then name the captain and the vice captain among them. For the team and for the auction desk. */
export function LineupForm({ squad, captain, vice, busy, button, onSave }: { squad: One[]; captain: string | null; vice: string | null; busy: boolean; button: string; onSave: (lineup: Lineup) => void }) {
  const [eleven, setEleven] = useState(() => squad.filter((p) => p.playing).map((p) => p.id))
  const [cap, setCap] = useState(captain ?? '')
  const [vc, setVc] = useState(vice ?? '')
  const full = eleven.length === ELEVEN
  const abroad = squad.filter((p) => p.overseas && eleven.includes(p.id)).length

  const toggle = (id: string) => {
    if (!eleven.includes(id)) { setEleven([...eleven, id]); return }
    setEleven(eleven.filter((x) => x !== id))
    if (cap === id) setCap('')
    if (vc === id) setVc('')
  }
  const choice = (label: string, value: string, set: (id: string) => void, other: string) => (
    <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-sm font-semibold">
      {label}
      <select className="nova-input" value={value} onChange={(e) => set(e.target.value)} disabled={!full} required>
        <option value="">{full ? 'Choose a player' : 'Pick the 11 first'}</option>
        {squad.filter((p) => eleven.includes(p.id)).map((p) => <option key={p.id} value={p.id} disabled={p.id === other}>{p.name}</option>)}
      </select>
    </label>
  )

  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); onSave({ eleven, captain: cap, vice: vc }) }}>
      <fieldset>
        <legend className="text-sm font-semibold">Playing 11 <span className={cn('ml-1 rounded-full px-2 py-0.5 text-xs', full ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900')}>{eleven.length} of {ELEVEN}</span> <span className="ml-1 text-xs font-normal text-nova-text-dim">✈ {abroad} of at most {ELEVEN_OVERSEAS} overseas</span></legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {squad.map((p) => {
            const on = eleven.includes(p.id)
            const barred = !on && (full || (p.overseas && abroad >= ELEVEN_OVERSEAS))
            return (
              <label key={p.id} className={cn('flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md border-2 px-3 py-1.5 text-sm', on ? 'border-nova-primary bg-nova-bg' : 'border-nova-ink/10', barred && 'cursor-not-allowed opacity-50')}>
                <input type="checkbox" className="h-5 w-5 flex-none accent-nova-primary" checked={on} disabled={barred} onChange={() => toggle(p.id)} />
                <span className="min-w-0"><strong>{p.name}</strong>{p.overseas ? ' ✈' : ''}<span className="block text-xs text-nova-text-dim">{p.role}</span></span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {choice('Captain (2x)', cap, setCap, vc)}
        {choice('Vice captain (1.5x)', vc, setVc, cap)}
        <Button type="submit" loading={busy} disabled={!full || !cap || !vc}>{button}</Button>
      </div>
    </form>
  )
}
