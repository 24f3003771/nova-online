'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Radio, RotateCcw, Save } from 'lucide-react'
import { resetDraw, saveIdeas } from '@/actions/adWar'
import { Button } from '@/components/ui/Button'
import { IDEAS_NEEDED, type Idea } from '@/lib/control/adWar'
import { ZONES, zoneName } from '@/lib/zones'

const goLive = () => window.open('/admin/ad-war/live', 'nova-ad-war-live', 'popup,width=1280,height=720')

export function AdWarDesk({ ideas }: { ideas: Idea[] }) {
  const router = useRouter()
  const [text, setText] = useState(ideas.map((i) => i.idea).join('\n'))
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [busy, start] = useTransition()
  const done = ideas.some((i) => i.zone)
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length

  const run = (step: () => Promise<{ error?: string }>, note: string) => {
    setError(''); setSaved('')
    start(async () => {
      const { error: message } = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) { setError(message); return }
      setSaved(note)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <p className={`rounded-full px-4 py-2 text-sm font-bold ${done ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}`}>
          {done ? 'The draw is done' : 'The draw has not run yet'}
        </p>
        <Button className="ml-auto" variant="danger" icon={<Radio size={16} />} onClick={goLive}>Go Live</Button>
      </div>
      {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{error}</p>}
      {saved && <p role="status" className="rounded-md bg-green-100 p-3 text-sm font-semibold text-green-900">{saved}</p>}

      {done ? (
        <section className="slab p-6">
          <h2 className="font-display text-2xl">Who got what</h2>
          <ul className="mt-3 divide-y divide-nova-ink/10">
            {ZONES.map((zone) => (
              <li key={zone} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="font-semibold">{zoneName(zone)}</span>
                <span>{ideas.find((i) => i.zone === zone)?.idea ?? '—'}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-nova-ink/10 pt-4">
            <Button variant="ghost" icon={<RotateCcw size={16} />} disabled={busy}
              onClick={() => { if (confirm('Undo the draw? Every zone loses its idea, and the draw can run again.')) run(resetDraw, 'The draw was undone. You can run it again on the live screen.') }}>
              Undo the draw
            </Button>
          </div>
        </section>
      ) : (
        <section className="slab p-6">
          <h2 className="font-display text-2xl">The {IDEAS_NEEDED} ideas</h2>
          <p className="mt-1 text-sm text-nova-text-dim">One idea on each line. The draw gives each zone one of them at random.</p>
          <textarea className="nova-input mt-3 min-h-[260px] text-base" value={text} onChange={(e) => setText(e.target.value)} aria-label="Ideas, one on each line" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button icon={<Save size={16} />} disabled={busy} onClick={() => run(() => saveIdeas(text), 'The ideas are saved.')}>{busy ? 'Saving…' : 'Save ideas'}</Button>
            <span className={`text-sm ${lines === IDEAS_NEEDED ? 'text-nova-text-dim' : 'font-semibold text-red-700'}`}>{lines} of {IDEAS_NEEDED} ideas</span>
          </div>
        </section>
      )}
    </div>
  )
}
