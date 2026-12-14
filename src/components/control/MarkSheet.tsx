'use client'

import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Printer } from 'lucide-react'
import { saveMarks } from '@/actions/judge'
import { Button } from '@/components/ui/Button'
import { entryCode, type Criterion, type Entry } from '@/lib/control/marking'

type Given = Entry & { marks: (number | null)[] | null; knows: boolean; link: string | null }
type Row = { marks: string[]; knows: boolean }
const good = (value: string, max: number) => /^\d{1,3}$/.test(value) && Number(value) <= max

/** Where one judge writes their marks. It saves by itself, and sending is final. */
export function MarkSheet({ token, criteria, entries, submitted, closed }: { token: string; criteria: Criterion[]; entries: Given[]; submitted: boolean; closed: boolean }) {
  const [rows, setRows] = useState<Record<string, Row>>(() => Object.fromEntries(entries.map((e) => [e.id, { marks: criteria.map((_, i) => String(e.marks?.[i] ?? '')), knows: e.knows }])))
  const [sent, setSent] = useState(submitted)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const latest = useRef(rows)
  const unsaved = useRef(new Set<string>())
  const timer = useRef<ReturnType<typeof setTimeout>>()
  // One save at a time, so an older one never lands on top of a newer one.
  const line = useRef<Promise<boolean>>(Promise.resolve(true))
  const locked = sent || closed || sending

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current.size) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => { window.removeEventListener('beforeunload', warn); clearTimeout(timer.current) }
  }, [])

  const finished = (row: Row) => row.knows || row.marks.every((mark, i) => good(mark, criteria[i][1]))
  const left = entries.filter((e) => !finished(rows[e.id])).length

  const save = (submit: boolean) => {
    clearTimeout(timer.current)
    line.current = line.current.then(async () => {
      const ids = submit ? entries.map((e) => e.id) : Array.from(unsaved.current)
      if (!ids.length) return true
      unsaved.current.clear()
      setNote('Saving…')
      const body = ids.map((entry) => ({ entry, knows: latest.current[entry].knows, marks: latest.current[entry].marks.map((mark, i) => (good(mark, criteria[i][1]) ? Number(mark) : null)) }))
      const { error: message } = await saveMarks(token, body, submit).catch(() => ({ error: 'The internet connection broke. Your last change is not saved yet' }))
      setError(message ?? '')
      setNote(message ? 'Not saved' : 'Saved')
      if (message) ids.forEach((id) => unsaved.current.add(id))
      return !message
    })
    return line.current
  }
  const put = (id: string, row: Row) => {
    latest.current = { ...latest.current, [id]: row }
    setRows(latest.current)
    unsaved.current.add(id)
    setNote('Not saved yet')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => save(false), 900)
  }
  const send = async () => {
    if (!window.confirm('Send your marks? You cannot change them after this.')) return
    setSending(true)
    if (await save(true)) setSent(true)
    setSending(false)
  }

  return (
    <div className="mt-5 flex flex-col gap-4 pb-28 print:pb-0">
      {(sent || closed) && <p role="status" className="rounded-md bg-emerald-100 p-4 font-semibold text-emerald-900">{sent ? 'Your marks are sent. Thank you! If something has to change, tell the Nova team and they will open it for you.' : 'Marking is closed for this event.'}</p>}
      {entries.map((entry) => {
        const row = rows[entry.id]
        return (
          <section key={entry.id} aria-label={entry.name} className="slab break-inside-avoid p-5">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-xl font-bold">{entryCode(entry.number)} · {entry.name}</h2>
                {entry.members.length > 0 && <p className="text-sm text-nova-text-dim">{entry.members.join(', ')}</p>}
                {entry.link ? <a href={entry.link} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-nova-primary underline">See their work <ExternalLink size={14} aria-hidden="true" /></a>
                  : <p className="py-1 text-sm text-nova-text-dim">Their project link is not added yet.</p>}
              </div>
              {!row.knows && row.marks.every((mark, i) => good(mark, criteria[i][1])) && <p className="font-display text-3xl leading-none">{row.marks.reduce((sum, mark) => sum + Number(mark), 0)}<span className="text-base text-nova-text-dim"> / {criteria.reduce((sum, [, max]) => sum + max, 0)}</span></p>}
            </div>
            <label className="mt-1 flex min-h-[44px] w-fit items-center gap-3 text-sm font-semibold">
              <input type="checkbox" checked={row.knows} disabled={locked} onChange={(e) => put(entry.id, { ...row, knows: e.target.checked })} className="h-5 w-5 accent-nova-primary" />
              I know this team, so I will not mark it
            </label>
            {!row.knows && (
              <div className="mt-2 divide-y divide-nova-ink/10">
                {criteria.map(([name, max], i) => {
                  const wrong = row.marks[i] !== '' && !good(row.marks[i], max)
                  return (
                    <label key={name} className="flex items-center gap-4 py-2">
                      <span className="flex-1">{name}{wrong && <span role="alert" className="block text-sm font-semibold text-red-700">A whole number from 0 to {max}</span>}</span>
                      <input inputMode="numeric" autoComplete="off" maxLength={3} value={row.marks[i]} disabled={locked} aria-invalid={wrong} aria-label={`${name}, ${entry.name}, out of ${max}`}
                        onChange={(e) => put(entry.id, { ...row, marks: row.marks.map((mark, at) => (at === i ? e.target.value.trim() : mark)) })} className="nova-input w-20 px-2 text-center" />
                      <span className="w-10 text-sm text-nova-text-dim">/ {max}</span>
                    </label>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-nova-ink/15 bg-white print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1 text-sm">
            {!sent && !closed && <p className="font-semibold">{left ? `${left} of ${entries.length} ${entries.length === 1 ? 'team' : 'teams'} left` : 'All teams are marked'}</p>}
            <p role="status" className="text-nova-text-dim">{note}</p>
            {error && <p role="alert" className="text-red-800">{error}. <button type="button" className="font-bold underline" onClick={() => save(false)}>Try again</button></p>}
          </div>
          <Button variant="outline" icon={<Printer size={16} />} aria-label="Print or save as PDF" onClick={() => window.print()}>PDF</Button>
          {!sent && !closed && <Button loading={sending} disabled={left > 0} onClick={send}>Send marks</Button>}
        </div>
      </div>
    </div>
  )
}
