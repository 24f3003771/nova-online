'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setAllowedListOnly } from '@/actions/settings'

export function AllowedListSwitch({ on }: { on: boolean }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')

  const flip = () => start(async () => {
    const answer = await setAllowedListOnly(!on).catch(() => ({ error: 'No connection. Please try again' }))
    setError(answer.error ?? '')
    router.refresh()
  })

  return (
    <div className="slab mb-8 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h2 id="list-switch" className="text-lg font-bold">Allowed list</h2>
          <p id="list-means" className="mt-1 leading-relaxed text-nova-text-dim">
            {on ? 'On. Only people on the list below can register.' : 'Off. Anyone with an IIMB email can register.'}
          </p>
        </div>
        <button
          type="button" role="switch" aria-checked={on} aria-labelledby="list-switch" aria-describedby="list-means" disabled={busy} onClick={flip}
          className={`relative h-9 w-16 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? 'bg-nova-primary' : 'bg-nova-ink/30'}`}
        >
          <span className={`absolute left-1 top-1 h-7 w-7 rounded-full bg-white transition-transform ${on ? 'translate-x-7' : ''}`} />
        </button>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-red-700">{error}</p>}
    </div>
  )
}
