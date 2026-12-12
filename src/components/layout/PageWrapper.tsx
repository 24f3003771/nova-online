import type { ReactNode } from 'react'

interface PageWrapperProps {
  children: ReactNode
  title?: string
  subtitle?: string
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl'
}

const widths = { sm: 'max-w-2xl', md: 'max-w-4xl', lg: 'max-w-6xl', xl: 'max-w-7xl' }

/** Every inner page opens on the same campus roofline as the landing page. */
export function PageWrapper({ children, title, subtitle, maxWidth = 'lg' }: PageWrapperProps) {
  return (
    <div className="min-h-screen w-full bg-nova-bg text-nova-text">
      <header className="skyline">
        {/* eslint-disable @next/next/no-img-element -- pre-sized static art */}
        <img className="skyline-trees" src="/campus/trees.webp" alt="" />
        <img className="skyline-wall" src="/campus/building-wide.webp" alt="" />
        {/* eslint-enable @next/next/no-img-element */}
        {title && (
          <div className="skyline-words">
            <div>
              <h1>{title}</h1>
              {subtitle && <p className="mx-auto">{subtitle}</p>}
            </div>
          </div>
        )}
      </header>
      <div className={`mx-auto w-full ${widths[maxWidth]} px-5 pb-24 pt-10 sm:px-8 sm:pt-14`}>{children}</div>
    </div>
  )
}
