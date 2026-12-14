'use client'

import { useState } from 'react'
import { ClipboardCopy, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function PrintButtons({ text }: { text: string }) {
  const [note, setNote] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="status" className="text-sm">{note}</p>
      <Button variant="outline" size="sm" className="min-h-[44px]" icon={<ClipboardCopy size={16} />}
        onClick={async () => { try { await navigator.clipboard.writeText(text); setNote('Copied') } catch { setNote('This browser did not allow copying') } }}>Copy as text</Button>
      <Button size="sm" className="min-h-[44px]" icon={<Printer size={16} />} onClick={() => window.print()}>Save as PDF</Button>
    </div>
  )
}
