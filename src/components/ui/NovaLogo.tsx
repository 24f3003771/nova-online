const heights = { sm: 'h-9', md: 'h-11', lg: 'h-16' }

/** IIMB, BBA DBE and the Nova Online pennant. It carries its own background, so it sits on any colour. */
export function NovaLogo({ size = 'md', className = '' }: { size?: keyof typeof heights; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small, pre-sized
    <img src="/logo.webp" width={780} height={216} alt="IIM Bangalore BBA DBE, Nova Online 26" className={`${heights[size]} w-auto max-w-none select-none ${className}`} />
  )
}
