interface NovaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'icon'
  className?: string
}

export function NovaLogo({ size = 'md', className = '' }: NovaLogoProps) {
  const sizes = {
    sm: 'h-6',
    md: 'h-8',
    lg: 'h-12',
    icon: 'h-8'
  }

  const s = sizes[size] || sizes.md

  return (
    <div className={`inline-flex items-center select-none rounded bg-white px-2 py-1 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img 
        src="/logo.webp" 
        alt="Nova Unplugged Logo" 
        className={`${s} w-auto object-contain`} 
      />
    </div>
  )
}
