import { redirect } from 'next/navigation'
import { isFull } from '@/lib/control/access'
import { historyFor, loadControl } from '@/lib/control/data'
import { DEPARTMENTS, JUDGE_STATUS, LEVELS, POSTS, STATUSES } from '@/lib/control/types'
import { formatIST } from '@/lib/utils/dateUtils'

const KIND = { crew: 'Person', event_heads: 'Event head', tasks: 'Task', documents: 'Document', event_sections: 'Event documentation', judges: 'Judge', judging_rounds: 'Marking' }
const FIELD: Record<string, string> = {
  full_name: 'name', department: 'team', post: 'role', access: 'permission', judging: 'sees judging', event_id: 'event', crew_id: 'head',
  owner_id: 'owner', details: 'notes', url: 'link', judging_only: 'judging only',
}
const WORDS: Record<string, string> = { ...DEPARTMENTS, ...LEVELS, ...POSTS, ...STATUSES, ...JUDGE_STATUS, open: 'Open', locked: 'Locked', approved: 'Approved', empty: 'Empty', draft: 'Draft', ready: 'Ready' }

export default async function HistoryPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  if (!isFull(control.access)) redirect('/admin/control/work')
  const rows = await historyFor(control)

  const people = new Map([...control.crew, ...control.trash.crew].map((c) => [c.id, c.full_name]))
  const events = new Map(control.events.map((e) => [e.id, e.title]))
  const show = (field: string, value: unknown) => {
    if (value === null || value === undefined || value === '') return 'empty'
    if (typeof value === 'boolean') return value ? 'yes' : 'no'
    if (field === 'owner_id' || field === 'crew_id') return people.get(String(value)) ?? 'someone'
    if (field === 'event_id') return events.get(String(value)) ?? 'an event'
    return ['department', 'post', 'access', 'status'].includes(field) ? WORDS[String(value)] ?? String(value) : String(value)
  }

  return (
    <section className="slab p-5 sm:p-6">
      <h2 className="font-display text-2xl">History</h2>
      <p className="text-sm text-nova-text-dim">The last 200 changes, written down by the database itself. Nobody can edit them here.</p>
      {rows.length === 0 ? <p className="py-4 text-nova-text-dim">{control.demo ? 'The demo keeps no history. With a real login, every change shows up here.' : 'No changes yet.'}</p> : (
        <ul className="divide-y divide-nova-ink/10">
          {rows.map((row) => (
            <li key={row.id} className="py-3">
              <p><strong>{row.who ?? 'Someone'}</strong> {row.action} <strong>{row.title}</strong></p>
              <p className="text-sm text-nova-text-dim">{KIND[row.kind]}, {formatIST(row.at, 'd MMM, h:mm a')}</p>
              {row.action === 'changed' && (
                <ul className="mt-1 text-sm">
                  {Object.entries(row.changes).map(([field, [was, now]]) => field === 'body' ? <li key={field}>The text was changed. The older text is under “Older versions” in that section.</li> : (
                    <li key={field} className="break-words">{FIELD[field] ?? field}: <span className="text-nova-text-dim line-through">{show(field, was)}</span> {show(field, now)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
