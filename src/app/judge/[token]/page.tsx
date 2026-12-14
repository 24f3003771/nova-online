import type { Metadata } from 'next'
import { MarkSheet } from '@/components/control/MarkSheet'
import { Markdown } from '@/components/control/Markdown'
import { NovaLogo } from '@/components/ui/NovaLogo'
import { loadJudge } from '@/lib/control/markingData'

export const dynamic = 'force-dynamic'
// The address is the key, so it must not reach search engines or the sites behind the project links.
export const metadata: Metadata = { title: 'Judging | Nova Online 2026', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function JudgePage({ params }: { params: { token: string } }) {
  const judge = await loadJudge(params.token)
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-6 sm:px-6 sm:py-10 print:p-0">
      <div className="mb-6 inline-block rounded-md bg-royalNavy p-3 print:hidden"><NovaLogo size="md" /></div>
      {!judge ? (
        <div className="slab p-8 text-center">
          <h1 className="font-display text-3xl text-nova-primary">This link does not work</h1>
          <p className="mt-2">Please ask the Nova team to send it to you again.</p>
        </div>
      ) : (
        <>
          <h1 className="font-display text-4xl">{judge.event}</h1>
          <p className="mt-1">Hello {judge.name}. Thank you for judging at Nova Online 2026. This link is only for you, so please do not share it.</p>
          <details open={!judge.entries.length} className="slab mt-5 p-5">
            <summary className="min-h-[32px] cursor-pointer text-lg font-bold">How to judge</summary>
            <div className="mt-3"><Markdown body={judge.rubric} /></div>
          </details>
          {judge.entries.length ? <MarkSheet token={params.token} criteria={judge.criteria} entries={judge.entries} submitted={judge.submitted} closed={judge.status !== 'open'} />
            : <p className="slab mt-5 p-5 font-semibold">Marking has not opened yet. The teams will show up here, on this same link.</p>}
        </>
      )}
    </main>
  )
}
