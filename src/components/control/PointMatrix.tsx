'use client'

import { useState, useTransition } from 'react'
import { Pencil } from 'lucide-react'
import { savePoints, type PointRow } from '@/actions/control'
import { Button } from '@/components/ui/Button'
import { PLACES } from '@/lib/control/document'

type Row = PointRow & { title: string }

export function PointMatrix({ rows, canEdit }: { rows: Row[]; canEdit: boolean }) {
  const [draft, setDraft] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  const before = new Map(rows.map((r) => [r.eventId, r.points.join()]))
  const changed = (draft ?? []).filter((r) => r.points.join() !== before.get(r.eventId))

  const put = (eventId: string, place: number, value: string) =>
    setDraft((all) => all!.map((r) => (r.eventId === eventId ? { ...r, points: r.points.map((p, i) => (i === place ? value : p)) } : r)))
  const save = () => {
    setError('')
    if (!changed.length) return setDraft(null)
    startTransition(async () => {
      const { error: message } = await savePoints(changed.map(({ eventId, version, points }) => ({ eventId, version, points }))).catch(() => ({ error: 'The internet connection broke. Try saving again' }))
      if (message) setError(message)
      else setDraft(null)
    })
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }}>
      {error && <p role="alert" className="mb-3 rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      <table className="w-full table-fixed border-collapse">
        <thead><tr className="border-b-2 border-nova-ink/10 text-xs sm:text-sm"><th className="w-[40%] py-2 pr-2 text-left align-bottom">Event</th>{PLACES.map((place) => <th key={place} className="px-1 py-2 text-center align-bottom sm:px-2">{place}</th>)}</tr></thead>
        <tbody className="divide-y divide-nova-ink/10">
          {(draft ?? rows).map((row) => (
            <tr key={row.eventId}>
              <th scope="row" className="py-2 pr-2 text-left text-sm font-semibold sm:text-base">{row.title}</th>
              {row.points.map((value, i) => (
                <td key={i} className="px-1 py-2 text-center sm:px-2">
                  {draft
                    ? <input type="number" inputMode="numeric" min={1} max={10000} required value={value} aria-label={`${row.title}, ${PLACES[i]}`} onChange={(e) => put(row.eventId, i, e.target.value)} className="min-h-[44px] w-full max-w-[96px] rounded-md border-2 border-nova-ink/20 bg-white px-1 text-center" />
                    : value || '-'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {canEdit && (
        <div className="mt-4 flex flex-wrap gap-2">
          {draft ? (
            <>
              {/* The keys keep React from turning this same button into "Save": the click would then submit the form at once and close it. */}
              <Button key="save" type="submit" loading={busy}>Save</Button>
              <Button key="cancel" variant="ghost" disabled={busy} onClick={() => { setDraft(null); setError('') }}>Cancel</Button>
            </>
          ) : <Button key="edit" type="button" size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} onClick={() => setDraft(rows)}>Edit points</Button>}
        </div>
      )}
    </form>
  )
}
