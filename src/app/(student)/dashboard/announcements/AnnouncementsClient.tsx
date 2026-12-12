'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatIST } from '@/lib/utils/dateUtils'
import { Modal } from '@/components/ui/Modal'

export function AnnouncementsClient({
  announcements,
  filter,
  page,
  totalPages
}: {
  announcements: any[]
  filter: string
  page: number
  totalPages: number
}) {
  const [selected, setSelected] = useState<any | null>(null)

  const byline = (a: any, pattern: string) => `${formatIST(a.created_at, pattern)}, ${a.users?.full_name || 'Nova team'}`

  return (
    <>
      <ul className="slab divide-y divide-nova-ink/10">
        {announcements.map(a => (
          <li key={a.id}>
            <button onClick={() => setSelected(a)} className="group flex w-full flex-col gap-5 px-5 py-6 text-left transition-all hover:bg-nova-bg sm:flex-row sm:px-7">
              {a.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.image_url} alt="" loading="lazy" className="h-40 w-full shrink-0 rounded object-cover sm:h-28 sm:w-44" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block break-words font-display text-2xl leading-tight group-hover:text-nova-primary">{a.title}</span>
                <span className="mt-2 line-clamp-3 whitespace-pre-wrap break-words leading-relaxed text-nova-text-dim">{a.body}</span>
                <span className="mt-3 block text-sm text-nova-muted">{byline(a, 'd MMM yyyy, h:mm a')}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          {page > 1 && <Link href={`/dashboard/announcements?filter=${filter}&page=${page - 1}`} className="nova-btn-quiet">Newer</Link>}
          <span className="text-sm font-semibold">Page {page} of {totalPages}</span>
          {page < totalPages && <Link href={`/dashboard/announcements?filter=${filter}&page=${page + 1}`} className="nova-btn-quiet">Older</Link>}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} size="lg" title={selected?.title}>
        {selected && (
          <div className="flex flex-col gap-5">
            {selected.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected.image_url} alt="" className="max-h-[60vh] w-full rounded object-contain" />
            )}
            <p className="whitespace-pre-wrap break-words leading-relaxed">{selected.body}</p>
            <p className="text-sm text-nova-muted">{byline(selected, 'EEEE d MMMM yyyy, h:mm a')}</p>
          </div>
        )}
      </Modal>
    </>
  )
}
