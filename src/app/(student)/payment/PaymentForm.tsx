'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { createClient } from '@/lib/neon/client'
import { Upload, Copy, Check } from 'lucide-react'
import type { UserRow, PaymentSubmissionRow } from '@/lib/neon/types'

interface PaymentFormProps {
  userData: UserRow | null
  submission: PaymentSubmissionRow | null
  userId: string
}

const UPI_ID   = process.env.NEXT_PUBLIC_UPI_ID   || 'novaunplugged@iimb'
const AMOUNT   = process.env.NEXT_PUBLIC_PAYMENT_AMOUNT || '999'

export function PaymentForm({ userData, submission, userId }: PaymentFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [utr, setUtr] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const paymentStatus = userData?.payment_status ?? 'pending'

  const copyUPI = () => {
    navigator.clipboard.writeText(UPI_ID)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 5 * 1024 * 1024) { setError('File size must be under 5MB'); return }
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setError(null)
  }

  const handleSubmit = () => {
    if (!utr.trim() || utr.trim().length < 12) { setError('Enter a valid UTR number (12+ digits)'); return }
    if (!file) { setError('Please upload your payment screenshot'); return }
    setError(null)

    startTransition(async () => {
      const db = createClient()
      // Upload screenshot
      const ext = file.name.split('.').pop()?.toLowerCase()
      const path = `${userId}/screenshot_${Date.now()}.${ext}`
      const { error: uploadErr } = await db.storage
        .from('payment-screenshots')
        .upload(path, file)
      if (uploadErr) { setError(`Upload failed: ${uploadErr.message}`); return }

      // Insert submission
      const { error: dbErr } = await db
        .from('payment_submissions')
        .insert({ user_id: userId, utr_number: utr.trim(), screenshot_url: path })
      if (dbErr) { setError(`Submission failed: ${dbErr.message}`); return }

      // Also reset the user's master status to 'pending' (if it was rejected)
      await db
        .from('users')
        .update({ payment_status: 'pending' })
        .eq('id', userId)

      window.location.reload()
    })
  }

  if (paymentStatus === 'approved') {
    return (
      <section className="slab mx-auto max-w-xl p-8 text-center sm:p-10">
        <h2 className="font-display text-4xl text-nova-success">You are paid up</h2>
        <p className="mx-auto mb-7 mt-3 max-w-[40ch] leading-relaxed">Your registration is confirmed. You can pick your events now.</p>
        <Button size="lg" onClick={() => router.push('/dashboard/events')}>See the events</Button>
      </section>
    )
  }

  if (submission?.status === 'pending') {
    return (
      <section className="slab mx-auto max-w-xl p-8 text-center sm:p-10">
        <h2 className="font-display text-4xl text-nova-primary">Marked for review</h2>
        <p className="mx-auto mt-3 max-w-[44ch] leading-relaxed">We have your payment proof and someone is checking it. This usually takes a few hours, which is still faster than a response sheet.</p>
        <p className="my-6 font-semibold">UTR <span className="font-mono">{submission.utr_number}</span></p>
        <Button variant="outline" onClick={() => window.location.reload()}>Check again</Button>
      </section>
    )
  }

  return (
    <div className="grid gap-8">
      {submission?.status === 'rejected' && (
        <div role="alert" className="rounded-md bg-red-100 px-5 py-4 text-red-900">
          <p className="font-bold">We could not accept your last payment proof. Please send it again.</p>
          {submission.admin_note && <p className="mt-1">Reason: {submission.admin_note}</p>}
        </div>
      )}

      <div className="grid items-start gap-8 md:grid-cols-2">
        <section className="slab p-6 sm:p-8">
          <h2 className="font-display text-3xl">Pay</h2>
          <p className="mt-4 font-display text-6xl leading-none text-nova-primary">₹{AMOUNT}</p>
          <div className="mt-6 flex items-center justify-between gap-4 border-y border-nova-ink/10 py-4">
            <div className="min-w-0">
              <p className="text-sm text-nova-muted">UPI ID</p>
              <p className="break-all font-mono font-bold">{UPI_ID}</p>
            </div>
            <Button variant="outline" icon={copied ? <Check size={16} /> : <Copy size={16} />} onClick={copyUPI} className="shrink-0">{copied ? 'Copied' : 'Copy'}</Button>
          </div>
          <p className="mt-4 leading-relaxed">Use any UPI app. Keep a screenshot and note the 12-digit UTR number.</p>
        </section>

        <section className="slab p-6 sm:p-8">
          <h2 className="mb-5 font-display text-3xl">Send proof</h2>
          {error && <p role="alert" className="mb-4 rounded-md bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">{error}</p>}
          <div className="flex flex-col gap-5">
            <Input label="UTR number" inputMode="numeric" value={utr} onChange={e => setUtr(e.target.value)} hint="12 to 16 digits, from your UPI app" required />
            <div>
              <p className="mb-1.5 text-sm font-semibold">Payment screenshot <span className="text-nova-accent">*</span></p>
              <label className={`flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-5 text-center transition-all focus-within:border-nova-primary ${preview ? 'border-nova-success bg-green-50' : 'border-nova-ink/25 hover:border-nova-primary hover:bg-nova-bg'}`}>
                <input type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Your screenshot" className="max-h-32 rounded object-contain" />
                ) : (
                  <>
                    <Upload size={24} className="text-nova-primary" aria-hidden="true" />
                    <span className="font-semibold">Choose an image</span>
                    <span className="text-sm text-nova-muted">JPG, PNG or WebP, up to 5 MB</span>
                  </>
                )}
              </label>
            </div>
            <Button size="lg" fullWidth loading={isPending} onClick={handleSubmit}>Send payment proof</Button>
          </div>
        </section>
      </div>
    </div>
  )
}
