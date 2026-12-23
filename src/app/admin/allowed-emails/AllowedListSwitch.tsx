'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setAllowedListOnly, setLoginOpen } from '@/actions/settings'

export function AllowedListSwitch({ on }: { on: boolean }) {
  return <Switch on={on} title="Allowed list" means={on ? 'On. Only people on the list below can register.' : 'Off. Anyone with an IIMB email can register.'} save={setAllowedListOnly} />
}

/** Show login or hide it. Hidden, students cannot log in or register, and no request goes to Microsoft. */
export function LoginSwitch({ on }: { on: boolean }) {
  return <Switch on={on} title="Student login" means={on
    ? 'Shown. Students can log in and register.'
    : 'Hidden. Students see "Login opens soon", with no form and no Microsoft button. Only the Nova team (level 2 and above) can log in, with a password, at /login?team=1.'} save={setLoginOpen} />
}

function Switch({ on, title, means, save }: { on: boolean; title: string; means: string; save: (on: boolean) => Promise<{ error?: string }> }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const id = title.toLowerCase().replace(/\W+/g, '-')

  const flip = () => start(async () => {
    const answer = await save(!on).catch(() => ({ error: 'No connection. Please try again' }))
    setError(answer.error ?? '')
    router.refresh()
  })

  return (
    <div className="slab mb-8 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-6">
        <div>
          <h2 id={`${id}-switch`} className="text-lg font-bold">{title}</h2>
          <p id={`${id}-means`} className="mt-1 leading-relaxed text-nova-text-dim">{means}</p>
        </div>
        <button
          type="button" role="switch" aria-checked={on} aria-labelledby={`${id}-switch`} aria-describedby={`${id}-means`} disabled={busy} onClick={flip}
          className={`relative h-9 w-16 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? 'bg-nova-primary' : 'bg-nova-ink/30'}`}
        >
          <span className={`absolute left-1 top-1 h-7 w-7 rounded-full bg-white transition-transform ${on ? 'translate-x-7' : ''}`} />
        </button>
      </div>
      {error && <p role="alert" className="mt-3 font-semibold text-red-700">{error}</p>}
    </div>
  )
}
