'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useTransition } from 'react'
import { createChecklist, restore, setEventHead, viewAs } from '@/actions/control'
import { Button, cn } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'

export function ControlTabs({ history, rubrics }: { history: boolean; rubrics: boolean }) {
  const pathname = usePathname()
  const tabs = [
    { href: '/admin/control', label: 'Overview' },
    { href: '/admin/control/work', label: 'My work' },
    { href: '/admin/control/events', label: 'Events' },
    { href: '/admin/control/timeline', label: 'Timeline' },
    ...(rubrics ? [{ href: '/admin/control/rubrics', label: 'Rubrics' }] : []),
    { href: '/admin/control/documents', label: 'Documents' },
    { href: '/admin/control/team', label: 'Team' },
  ]
  const rare = [...(history ? [{ href: '/admin/control/history', label: 'History' }] : []), { href: '/admin/control/trash', label: 'Trash' }]
  return (
    <nav aria-label="Control room" className="mb-8 flex flex-wrap gap-x-1 border-b-2 border-nova-ink/10">
      {tabs.map(({ href, label }) => {
        const active = href === '/admin/control' ? pathname === href : pathname.startsWith(href)
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}
            className={cn('flex min-h-[44px] items-center whitespace-nowrap border-b-4 px-4 font-semibold', active ? 'border-nova-primary text-nova-primary' : 'border-transparent text-nova-text-dim hover:text-nova-text')}>
            {label}
          </Link>
        )
      })}
      <span className="flex sm:ml-auto">
        {rare.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={pathname.startsWith(href) ? 'page' : undefined}
            className={cn('flex min-h-[44px] items-center px-4 text-sm', pathname.startsWith(href) ? 'font-semibold text-nova-primary' : 'text-nova-text-dim hover:text-nova-text')}>{label}</Link>
        ))}
      </span>
    </nav>
  )
}

/** Demo logins only. */
export function ViewAs({ people, current }: { people: { id: string; label: string }[]; current: string }) {
  const [busy, startTransition] = useTransition()
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-amber-100 px-4 py-3 text-sm text-amber-900">
      <p className="flex-1"><strong>Demo.</strong> Progress and document links are made up. Nothing here reaches the database.</p>
      <label className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
        See it as
        <select value={current} disabled={busy} onChange={(e) => { const id = e.target.value; startTransition(async () => { await viewAs(id) }) }} className="min-h-[44px] min-w-0 max-w-full rounded-md border-2 border-amber-900/30 bg-white px-3">
          {people.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
    </div>
  )
}

export function HeadPicker({ eventId, slot, version, value, people }: { eventId: string; slot: 1 | 2; version: number; value: string; people: { value: string; label: string }[] }) {
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  return (
    <Select id={`head-${slot}`} label={`Event head ${slot}`} value={value} disabled={busy} error={error} options={[{ value: '', label: 'Nobody yet' }, ...people]}
      onChange={(e) => { const id = e.target.value; setError(''); startTransition(async () => { setError((await setEventHead(eventId, slot, version, id)).error ?? '') }) }} />
  )
}

export function RestoreButton({ kind, id, version, title }: { kind: 'task' | 'doc' | 'person' | 'judge'; id: string; version: number; title: string }) {
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  return (
    <div>
      <Button variant="outline" size="sm" className="min-h-[44px]" loading={busy} aria-label={`Bring back ${title}`}
        onClick={() => { setError(''); startTransition(async () => { setError((await restore(kind, id, version)).error ?? '') }) }}>Bring back</Button>
      {error && <p role="alert" className="mt-1 text-sm text-red-800">{error}</p>}
    </div>
  )
}

export function MakeChecklist({ eventId }: { eventId: string }) {
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  const make = (judged: boolean) => { setError(''); startTransition(async () => { setError((await createChecklist(eventId, judged)).error ?? '') }) }
  return (
    <div className="mb-4 rounded-md bg-nova-bg p-5">
      <p className="font-semibold">This event has no checklist yet. How is it judged?</p>
      <p className="mb-4 mt-1 text-sm text-nova-text-dim">The tasks and owners are filled in for you. You can change them after.</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => make(true)}>External judges</Button>
        <Button variant="outline" disabled={busy} onClick={() => make(false)}>Points or score</Button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </div>
  )
}
