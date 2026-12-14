import { RestoreButton } from '@/components/control/Bits'
import { loadControl, trashFor } from '@/lib/control/data'
import { formatIST } from '@/lib/utils/dateUtils'

const KIND = { task: 'Task', doc: 'Document', person: 'Person', judge: 'Judge' }

export default async function TrashPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const rows = trashFor(loaded.control)
  return (
    <section className="slab p-5 sm:p-6">
      <h2 className="font-display text-2xl">Trash</h2>
      <p className="text-sm text-nova-text-dim">Deleted things you can bring back. Nothing is ever removed from here.</p>
      {rows.length === 0 ? <p className="py-4 text-nova-text-dim">The trash is empty.</p> : (
        <ul className="divide-y divide-nova-ink/10">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-[200px] flex-1">
                <p className="font-semibold">{row.title}</p>
                <p className="text-sm text-nova-text-dim">{KIND[row.kind]}, deleted {row.by && `by ${row.by} `}on {formatIST(row.at, 'd MMM, h:mm a')}</p>
              </div>
              <RestoreButton kind={row.kind} id={row.id} version={row.version} title={row.title} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
