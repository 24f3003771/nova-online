import { DocList } from '@/components/control/DocList'
import { seesJudging } from '@/lib/control/access'
import { choicesFor, docsFor, loadControl } from '@/lib/control/data'

export default async function ControlDocumentsPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  return (
    <section className="slab p-5 sm:p-6">
      <h2 className="font-display text-2xl">Documents</h2>
      <p className="text-sm text-nova-text-dim">The files stay in Google Drive. This is where everyone finds the right one.</p>
      <DocList docs={docsFor(control)} choices={choicesFor(control, 'doc')} seesJudging={seesJudging(control.access)} empty="No documents yet." />
    </section>
  )
}
