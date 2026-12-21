'use client'

import { useEffect } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'

/** Opens the print window, where Save as PDF makes the file. Once by itself when the page opens, and again from the button. */
export function PrintNow({ file }: { file: string }) {
  const print = () => {
    // The browser names the PDF after the page
    const title = document.title
    document.title = file
    window.print()
    document.title = title
  }
  useEffect(() => {
    const t = setTimeout(print, 600)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <Button size="sm" className="min-h-[44px]" icon={<Download size={16} />} onClick={print}>Save as PDF</Button>
}
