'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { enterZone } from '@/actions/zr'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function ZrCode() {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  return (
    <form className="slab flex flex-col gap-4 p-6 sm:p-8" onSubmit={(e) => {
      e.preventDefault()
      setError('')
      start(async () => {
        const answer = await enterZone(code).catch(() => ({ error: 'The internet connection broke. Try again' }))
        if (answer.error) setError(answer.error)
        else router.refresh()
      })
    }}>
      <Input label="Zone code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="NZ1-XXXX-XXXX" maxLength={20}
        autoComplete="off" autoCapitalize="characters" spellCheck={false} required error={error} hint="The Nova team sends each ZR their own code. Please do not share it." />
      <Button type="submit" size="lg" loading={busy} disabled={!code.trim()}>Open my zone</Button>
    </form>
  )
}
