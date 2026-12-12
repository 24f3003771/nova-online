'use client'

import { useEffect } from 'react'
import { enableLite, isLite } from '@/lib/lite'

const SAMPLE = 50
const SLOW_FRAME_MS = 24 // about 40fps

/** Watches one second of real frames after load, and switches to lite mode if this device cannot keep up. */
export function PerfGuard() {
  useEffect(() => {
    if (isLite()) return
    let raf = 0
    const timer = setTimeout(() => {
      const gaps: number[] = []
      let last = performance.now()
      const tick = (now: number) => {
        if (document.hidden) return
        gaps.push(now - last)
        last = now
        if (gaps.length < SAMPLE) raf = requestAnimationFrame(tick)
        else if (gaps.sort((a, b) => a - b)[SAMPLE >> 1] > SLOW_FRAME_MS) enableLite()
      }
      raf = requestAnimationFrame(tick)
    }, 3500)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [])

  return null
}
