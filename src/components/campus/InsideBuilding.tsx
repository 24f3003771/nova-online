import type { ReactNode } from 'react'

/** The room behind the main door: register and login both happen in here. */
export function InsideBuilding({ title, lead, wide = false, children }: { title: string; lead: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className="inside">
      <picture className="inside-room" aria-hidden="true">
        <source media="(max-aspect-ratio: 4/5)" srcSet="/campus/courtyard-sm.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
        <img src="/campus/courtyard.webp" alt="" fetchPriority="high" />
      </picture>
      <div className={`mx-auto grid min-h-[100svh] w-full max-w-[1240px] content-center items-center gap-8 px-4 pb-32 pt-24 sm:px-8 ${wide ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,680px)]' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]'}`}>
        <div className="inside-words">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/campus/iimb-logo.webp" width={552} height={328} alt="IIM Bangalore" />
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
        <div className="slab p-5 shadow-glass sm:p-8">{children}</div>
      </div>
    </div>
  )
}

export function FormNote({ children, good = false }: { children: ReactNode; good?: boolean }) {
  return (
    <div role="alert" className={`mb-5 rounded-md px-4 py-3 text-sm font-semibold ${good ? 'bg-green-100 text-green-900' : 'bg-red-100 text-red-900'}`}>
      {children}
    </div>
  )
}
