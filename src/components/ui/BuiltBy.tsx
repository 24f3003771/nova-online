import { ContactName } from '@/components/ui/ContactName'
import { ISHAAN, ISHAAN_LINKS, MADHWENDRA } from '@/lib/team'

/** "Built by Ishaan Jha and Madhwendra Shukla", for coloured backgrounds. */
export function BuiltBy({ photo = false, className = '' }: { photo?: boolean; className?: string }) {
  const link = 'font-semibold text-white underline decoration-white/40 underline-offset-4 hover:text-festiveGold'
  return (
    <p className={`${photo ? 'flex items-center gap-4' : ''} ${className}`}>
      {photo && (
        <span className="flex shrink-0" aria-hidden="true">
          {/* eslint-disable @next/next/no-img-element -- pre-sized */}
          <img src="/team/ishaan.webp" alt="" width={56} height={56} loading="lazy" className="relative h-14 w-14 rounded-full border-2 border-nova-leaf object-cover" />
          <img src="/team/madhwendra.webp" alt="" width={56} height={56} loading="lazy" className="-ml-4 h-14 w-14 rounded-full border-2 border-nova-leaf object-cover" />
          {/* eslint-enable @next/next/no-img-element */}
        </span>
      )}
      <span>
        Built by <ContactName name={ISHAAN.name} links={ISHAAN_LINKS} className={link} /> and{' '}
        <a href={MADHWENDRA.linkedin} target="_blank" rel="noopener noreferrer" className={link}>{MADHWENDRA.name}</a>
      </span>
    </p>
  )
}
