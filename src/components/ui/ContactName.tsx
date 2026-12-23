'use client'

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ExternalLink } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'

/** A name, or the words inside, that opens a small list of ways to reach the person. */
export function ContactName({ name, links, className, children }: { name: string; links: { label: string; href: string }[]; className?: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>{children ?? name}</button>
      {open && createPortal(
        <Modal open onClose={() => setOpen(false)} title={name} size="sm">
          <ul className="grid gap-3">
            {links.map((link, i) => (
              <li key={link.label}>
                <a href={link.href} autoFocus={i === 0} target="_blank" rel="noopener noreferrer" className="nova-btn-quiet w-full justify-between">
                  {link.label} <ExternalLink size={16} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Modal>, document.body)}
    </>
  )
}
