/** The big numbers at the top of a panel */
export function Tiles({ items }: { items: { label: string; value: number; note?: string }[] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(({ label, value, note }) => (
        <div key={label} className="rounded-md bg-nova-bg px-4 py-3">
          <dt className="text-sm font-semibold">{label}</dt>
          <dd><span className="font-display text-4xl tabular-nums text-nova-primary">{value}</span>{note && <span className="block text-sm text-nova-text-dim">{note}</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A number in a table with a bar next to it. `most` is the highest number of the column. */
export function Bar({ value, most }: { value: number; most: number }) {
  return (
    <span className="flex items-center gap-3">
      <span className="w-8 shrink-0 text-right font-bold tabular-nums">{value}</span>
      <span aria-hidden="true" className="h-3 min-w-[70px] flex-1"><span className="block h-full rounded-r bg-nova-primary" style={{ width: `${most ? (value / most) * 100 : 0}%` }} /></span>
    </span>
  )
}
