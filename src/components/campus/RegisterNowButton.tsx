'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import Link from 'next/link'

/** "Now", written in the scripts you hear across an IIM Bangalore batch. */
export const nowTranslations = ['NOW', 'नाऊ', 'নাউ', 'ਨਾਉ', 'નાઉ', 'నౌ', 'ನೌ', 'നൗ']

const SWAP_MS = 1500

export function RegisterNowButton({ signedIn = false, onClick }: { signedIn?: boolean; onClick?: (e: MouseEvent) => void }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (signedIn) return
    const id = setInterval(() => setIndex((i) => (i + 1) % nowTranslations.length), SWAP_MS)
    return () => clearInterval(id)
  }, [signedIn])

  const shell =
    'festive-pill-btn campus-cta inline-flex items-center justify-center rounded-full text-royalNavy-dark font-festiveCaps lowercase tracking-widest'

  if (signedIn) {
    return (
      <Link href="/dashboard" onClick={onClick} className={shell}>
        Go inside
      </Link>
    )
  }

  return (
    <Link href="/register" onClick={onClick} aria-label="Register now" className={shell}>
      <span aria-hidden="true">register</span>
      {/* Every word shares one grid cell, so the button never changes width */}
      <span aria-hidden="true" className="campus-now">
        {nowTranslations.map((word, i) => (
          <span key={word} data-on={i === index}>
            {word}
          </span>
        ))}
      </span>
    </Link>
  )
}
