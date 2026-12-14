'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useState, useTransition } from 'react'
import { ChevronDown, Pencil, Sparkles } from 'lucide-react'
import { saveSection, sectionVersions } from '@/actions/control'
import { Button, cn } from '@/components/ui/Button'
import { SECTION_STATUS, SECTIONS, sectionTitle, type SectionKey, type SectionStatus } from '@/lib/control/document'
import type { SectionView } from '@/lib/control/types'
import { formatIST } from '@/lib/utils/dateUtils'
import { Markdown } from './Markdown'
import { PasteDocument } from './PasteDocument'

// Only loaded when someone starts writing
const BodyEditor = dynamic(() => import('./BodyEditor'), { ssr: false, loading: () => <div className="nova-input min-h-[280px]">Opening…</div> })
const BADGE: Record<SectionStatus, string> = { empty: 'badge-rejected', draft: 'badge-pending', ready: 'badge-approved' }
type Draft = { key: SectionKey; version: number; body: string; from: string; /** Changes when the editor must start again. */ round: number; recovered: boolean; ready: boolean }
type Versions = Awaited<ReturnType<typeof sectionVersions>>['versions']

/** The sections of one event. One is open at a time, and each is saved on its own, so two people can write at once. */
export function EventDocument({ eventId, title, heads = [], sections, wanted = null, single }: {
  eventId: string; title: string; heads?: string[]; sections: SectionView[]; wanted?: SectionKey | null
  /** One section of one event, as a row that carries the name of the event. */
  single?: boolean
}) {
  const [openKey, setOpenKey] = useState<SectionKey | null>(wanted)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [versions, setVersions] = useState<Versions | null>(null)
  const [pasting, setPasting] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  const dirty = !!draft && draft.body !== draft.from
  const canEdit = sections.some((s) => s.canEdit)

  // Unsaved text also stays in this browser, so a closed tab or a lost connection costs nothing.
  const spot = (key: SectionKey) => `nova-draft:${eventId}:${key}`
  const forget = (key: SectionKey) => { try { localStorage.removeItem(spot(key)) } catch {} }
  const remember = (next: Draft) => { try { localStorage.setItem(spot(next.key), JSON.stringify({ version: next.version, body: next.body })) } catch {} }

  useEffect(() => { if (wanted && !dirty) { setOpenKey(wanted); setDraft(null) } }, [wanted]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const leave = () => {
    if (dirty && !window.confirm(`You have not saved ${sectionTitle(draft!.key)}. Throw your changes away?`)) return false
    if (draft) forget(draft.key)
    setDraft(null); setVersions(null); setError('')
    return true
  }
  const toggle = (key: SectionKey) => { if (leave()) setOpenKey(openKey === key ? null : key) }
  const edit = (section: SectionView, body?: string) => {
    const from = section.body || SECTIONS.find((s) => s.key === section.key)!.start
    let next: Draft = { key: section.key, version: section.version, body: body ?? from, from, round: (draft?.round ?? 0) + 1, recovered: false, ready: section.status === 'ready' }
    if (body === undefined) {
      try {
        const kept = JSON.parse(localStorage.getItem(spot(section.key)) ?? 'null')
        if (typeof kept?.body === 'string' && kept.body !== from && typeof kept.version === 'number') next = { ...next, body: kept.body, version: kept.version, recovered: true }
      } catch {}
    }
    setError(''); setVersions(null); setDraft(next)
  }
  const save = (key: SectionKey, version: number, body: string, ready: boolean) => {
    setError('')
    startTransition(async () => {
      try {
        const { error: message } = await saveSection(eventId, key, version, body, ready)
        if (message) return setError(message)
        forget(key)
        setDraft(null)
      } catch { setError('The internet connection broke. Your text is still here. Try saving again') }
    })
  }
  const showVersions = (key: SectionKey) => {
    setError('')
    startTransition(async () => {
      const { error: message, versions: found } = await sectionVersions(eventId, key)
      if (message) setError(message)
      else setVersions(found)
    })
  }
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); setNote(done) } catch { setNote('This browser did not allow copying') }
  }

  const ready = sections.filter((s) => s.status === 'ready').length
  return (
    <div>
      {!single && <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p><strong>{ready} of {sections.length}</strong> sections ready. <Link href={`/admin/control/events/${eventId}/document`} className="font-semibold text-nova-primary underline underline-offset-4">Final document (PDF)</Link></p>
        {canEdit && <Button size="sm" className="min-h-[44px]" icon={<Sparkles size={16} />} onClick={() => { if (leave()) setPasting(true) }}>Fill it with AI</Button>}
      </div>}
      <p role="status" className={cn('text-sm', note && 'mt-2')}>{note}</p>

      <ol className={cn('divide-y divide-nova-ink/10 border-t border-nova-ink/10', !single && 'mt-3')}>
        {sections.map((section, i) => {
          const open = openKey === section.key
          const writing = draft?.key === section.key ? draft : null
          const name = sectionTitle(section.key)
          return (
            <li key={section.key}>
              <button type="button" aria-expanded={open} onClick={() => toggle(section.key)} className="flex min-h-[52px] w-full flex-wrap items-center gap-x-3 gap-y-1 py-2 text-left">
                <span className="min-w-[180px] flex-1 font-semibold">{single ? title : `${i + 1}. ${name}`}</span>
                <span className={BADGE[section.status]}>{SECTION_STATUS[section.status]}</span>
                <ChevronDown size={18} aria-hidden="true" className={cn('transition-transform', open && 'rotate-180')} />
              </button>
              {open && (
                <div className="pb-6 pt-1">
                  {error && <p role="alert" className="mb-3 rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
                  {writing ? (
                    <>
                      {writing.recovered && (
                        <div className="mb-3 flex flex-wrap items-center gap-x-4 rounded-md bg-amber-100 px-4 py-2 text-sm text-amber-900">
                          <p className="flex-1">This is your unsaved text from last time.{writing.version !== section.version && ' Someone has changed the section since, so this cannot be saved as it is. Copy what you need first.'}</p>
                          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => { forget(section.key); edit(section) }}>Start from the saved text</Button>
                        </div>
                      )}
                      <BodyEditor key={`${section.key}-${writing.round}`} label={name} body={writing.body} onChange={(body) => { const next = { ...writing, body }; setDraft(next); remember(next) }} />
                      <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 font-semibold">
                        <input type="checkbox" checked={writing.ready} onChange={(e) => setDraft({ ...writing, ready: e.target.checked })} className="h-5 w-5 accent-nova-primary" />This section is ready
                      </label>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button loading={busy} onClick={() => save(section.key, writing.version, writing.body, writing.ready)}>Save</Button>
                        <Button variant="ghost" disabled={busy} onClick={leave}>Cancel</Button>
                      </div>
                    </>
                  ) : (
                    <>
                      {section.body ? <Markdown body={section.body} /> : <p className="text-nova-text-dim">Nothing is written here yet.</p>}
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                        {section.canEdit && <Button size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} onClick={() => edit(section)}>{section.body ? 'Edit' : 'Start writing'}</Button>}
                        {section.canEdit && section.body && section.status !== 'ready' && <Button variant="success" size="sm" className="min-h-[44px]" loading={busy} onClick={() => save(section.key, section.version, section.body, true)}>Mark ready</Button>}
                        {section.at && <p className="text-sm text-nova-text-dim">{section.by && `${section.by}, `}{formatIST(section.at, 'd MMM, h:mm a')}</p>}
                      </div>
                      <details className="mt-2 text-sm">
                        <summary className="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-nova-text-dim">More</summary>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => copy(`${window.location.origin}/admin/control/events/${eventId}?section=${section.key}#document`, `Link to ${name} copied. It opens for people on the team.`)}>Copy link</Button>
                          {section.canEdit && section.version > 0 && <Button variant="ghost" size="sm" className="min-h-[44px]" disabled={busy} onClick={() => showVersions(section.key)}>Older versions</Button>}
                        </div>
                      </details>
                      {versions && (
                        <ul className="mt-4 divide-y divide-nova-ink/10 rounded-md bg-nova-bg px-4">
                          {versions.length === 0 && <li className="py-3 text-sm">There are no older versions.</li>}
                          {versions.map((v) => (
                            <li key={v.at} className="py-3">
                              <details>
                                <summary className="min-h-[32px] cursor-pointer text-sm font-semibold">{formatIST(v.at, 'd MMM, h:mm a')}{v.who && `, ${v.who}`}{v.body === section.body && ' (this one)'}</summary>
                                <div className="mt-2 max-h-80 overflow-y-auto rounded-md bg-white p-3 text-sm"><Markdown body={v.body} /></div>
                                {v.body !== section.body && <Button variant="outline" size="sm" className="mt-2 min-h-[44px]" onClick={() => edit(section, v.body)}>Use this text</Button>}
                              </details>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {pasting && <PasteDocument eventId={eventId} title={title} heads={heads} sections={sections} onClose={() => setPasting(false)} />}
    </div>
  )
}
