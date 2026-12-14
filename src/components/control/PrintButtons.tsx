'use client'

import { useState } from 'react'
import { ClipboardCopy, Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function PrintButtons({ text, file }: { text: string; file: string }) {
  const [note, setNote] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="status" className="text-sm">{note}</p>
      <Button variant="outline" size="sm" className="min-h-[44px]" icon={<ClipboardCopy size={16} />}
        onClick={async () => { try { await navigator.clipboard.writeText(text); setNote('Copied') } catch { setNote('This browser did not allow copying') } }}>Copy as text</Button>
      <Button size="sm" className="min-h-[44px]" icon={<Printer size={16} />} onClick={() => {
        // The browser names the PDF after the page
        const title = document.title
        document.title = file
        window.print()
        document.title = title
      }}>Save as PDF</Button>
    </div>
  )
}
