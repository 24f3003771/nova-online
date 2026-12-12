import type { ReactNode } from 'react'

/** What a page shows before there is anything to show: a postcard of the campus, and a plain sentence. */
export function EmptyLawn({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="slab grid overflow-hidden md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col items-start justify-center gap-4 p-7 sm:p-10">
        <h2 className="font-display text-3xl leading-tight text-nova-primary sm:text-4xl">{title}</h2>
        <p className="max-w-[44ch] text-lg leading-relaxed">{children}</p>
        {action}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
      <img src="/campus/postcard.webp" alt="" loading="lazy" className="h-56 w-full object-cover object-[50%_75%] md:h-full md:min-h-[320px]" />
    </section>
  )
}
