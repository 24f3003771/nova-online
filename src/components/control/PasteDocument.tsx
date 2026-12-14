'use client'

import { useState, useTransition } from 'react'
import { importSections } from '@/actions/control'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { aiPrompt, SECTIONS, sectionTitle, splitDocument, type Loose, type SectionKey } from '@/lib/control/document'
import type { SectionView } from '@/lib/control/types'
import { Markdown } from './Markdown'

/** `version` is the one that was on the screen when the person chose to replace it. */
type Piece = { key: SectionKey; body: string; choice: '' | 'replace' | 'keep'; version: number }
type Extra = Loose & { to: '' | 'leave' | SectionKey }

/** Takes a whole document in one go, shows where each part would land, and saves only what the person agreed to. */
export function PasteDocument({ eventId, title, heads, sections, onClose }: { eventId: string; title: string; heads: string[]; sections: SectionView[]; onClose: () => void }) {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState('')
  const [pieces, setPieces] = useState<Piece[] | null>(null)
  const [extras, setExtras] = useState<Extra[]>([])
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()
  const now = (key: SectionKey) => sections.find((s) => s.key === key)!
  const [skipped, setSkipped] = useState<SectionKey[]>([])

  const sort = () => {
    const split = splitDocument(text)
    setError('')
    setExtras(split.loose.map((part) => ({ ...part, to: part.intro ? 'leave' : '' })))
    const mine = split.sections.filter(({ key }) => now(key))
    setSkipped(split.sections.filter(({ key }) => !now(key)).map(({ key }) => key))
    setPieces(mine.map(({ key, body }) => {
      const { body: old, canEdit, version } = now(key)
      return { key, body, version, choice: !canEdit || old === body ? 'keep' : old ? '' : 'replace' }
    }))
  }
  const choose = (key: SectionKey, choice: Piece['choice']) => setPieces((all) => all!.map((p) => (p.key === key ? { ...p, choice, version: now(key).version } : p)))

  /** What each section would hold afterwards. A part that fitted nowhere goes below what is there. */
  const result = () => {
    const next = new Map<SectionKey, { key: SectionKey; version: number; body: string }>()
    for (const { key, body, version, choice } of pieces ?? []) if (choice === 'replace') next.set(key, { key, body, version })
    for (const { to, body } of extras) {
      if (!to || to === 'leave') continue
      const base = next.get(to) ?? { key: to, body: now(to).body, version: now(to).version }
      next.set(to, { ...base, body: `${base.body}\n\n${body}`.trim() })
    }
    return Array.from(next.values())
  }
  const open = (pieces ?? []).filter((p) => !p.choice).length + extras.filter((x) => !x.to).length
  const items = result()

  const save = () => {
    setError('')
    startTransition(async () => {
      const { error: message, saved } = await importSections(eventId, items)
      if (!message) return onClose()
      setError(message)
      const isSaved = (key: string) => saved.includes(key)
      // What is in stays in. The rest has to be looked at again, next to the newest text.
      if (saved.length) setExtras((all) => all.filter((x) => !isSaved(x.to)))
      setPieces((all) => all!.filter((p) => !isSaved(p.key)).map((p) => (p.choice === 'replace' ? { ...p, choice: '' } : p)))
    })
  }
  const close = () => { if (!text.trim() || window.confirm('Close without saving what you pasted?')) onClose() }
  const missing = pieces ? SECTIONS.filter((s) => now(s.key) && !pieces.some((p) => p.key === s.key)) : []

  return (
    <Modal open onClose={close} size="xl" title={pieces ? 'Check before you save' : 'Fill it with AI'}>
      {error && <p role="alert" className="mb-4 rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      {!pieces ? (
        <div className="flex flex-col gap-6">
          <div>
            <p className="text-lg font-bold">1. Ask Claude or ChatGPT</p>
            <p className="mb-3 text-nova-text-dim">Copy this request, paste it there, and add your notes or rules below it.</p>
            <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(aiPrompt(title, heads)); setCopied('Copied') } catch { setCopied('This browser did not allow copying') } }}>Copy the request</Button>
            <span role="status" className="ml-3 text-sm font-semibold">{copied}</span>
          </div>
          <div>
            <label htmlFor="full-document" className="text-lg font-bold">2. Paste the answer here</label>
            <p className="mb-3 text-nova-text-dim">You see where everything goes before it is saved. A finished document with the same ten headings works too.</p>
            <textarea id="full-document" value={text} onChange={(e) => setText(e.target.value)} rows={8} className="nova-input resize-y text-sm" />
          </div>
          <Button fullWidth disabled={!text.trim()} onClick={sort}>Next</Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {pieces.map((piece) => {
            const old = now(piece.key)
            const same = old.body === piece.body
            return (
              <section key={piece.key} className="rounded-md border-2 border-nova-ink/15 p-4">
                <h3 className="text-lg font-bold">{sectionTitle(piece.key)}</h3>
                {same ? <p className="text-sm text-nova-text-dim">Already the same. Nothing to save.</p> : !old.canEdit ? <p className="text-sm text-nova-text-dim">You cannot change this section, so it is left out.</p> : old.body ? (
                  <>
                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                      <Side title="There now" body={old.body} />
                      <Side title="Pasted" body={piece.body} />
                    </div>
                    <fieldset className="mt-3 flex flex-wrap gap-x-6">
                      <legend className="sr-only">What to do with {sectionTitle(piece.key)}</legend>
                      {([['keep', 'Keep what is there'], ['replace', 'Use the pasted text']] as const).map(([value, words]) => (
                        <label key={value} className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold">
                          <input type="radio" name={`choice-${piece.key}`} checked={piece.choice === value} onChange={() => choose(piece.key, value)} className="h-5 w-5 accent-nova-primary" />{words}
                        </label>
                      ))}
                    </fieldset>
                    {old.status === 'ready' && piece.choice === 'replace' && <p className="text-sm font-medium text-nova-warning">This section was ready. It goes back to draft.</p>}
                  </>
                ) : <Side title="New" body={piece.body} />}
              </section>
            )
          })}

          {extras.map((extra, i) => (
            <section key={i} className="rounded-md border-2 border-amber-400 bg-amber-50 p-4">
              <h3 className="text-lg font-bold">{extra.intro ? 'Text above the first section' : extra.title || 'No section heading found'}</h3>
              <Side title="Pasted" body={extra.body} />
              <label className="mt-3 flex flex-wrap items-center gap-3 font-semibold">
                Where does this go?
                <select value={extra.to} onChange={(e) => { const to = e.target.value as Extra['to']; setExtras((all) => all.map((x, j) => (j === i ? { ...x, to } : x))) }} className="nova-input w-auto max-w-full">
                  {!extra.intro && <option value="">Choose</option>}
                  <option value="leave">Leave it out</option>
                  {sections.filter((s) => s.canEdit).map((s) => <option key={s.key} value={s.key}>Add to {sectionTitle(s.key)}</option>)}
                </select>
              </label>
            </section>
          ))}

          {skipped.length > 0 && <p className="text-sm text-nova-text-dim">Left out, because the Judgement head writes them: {skipped.map(sectionTitle).join(', ')}.</p>}
          {missing.length > 0 && <p className="text-sm text-nova-text-dim">Not in your text, so they stay as they are: {missing.map((s) => s.title).join(', ')}.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" disabled={busy} onClick={() => { setPieces(null); setError('') }}>Back</Button>
            <Button loading={busy} disabled={open > 0 || items.length === 0} onClick={save} className="flex-1">{items.length ? `Save ${items.length} ${items.length === 1 ? 'section' : 'sections'} as draft` : 'Nothing to save'}</Button>
          </div>
          {open > 0 && <p className="text-sm font-medium text-nova-warning">Choose what to do with {open} more {open === 1 ? 'part' : 'parts'} above.</p>}
        </div>
      )}
    </Modal>
  )
}

const Side = ({ title, body }: { title: string; body: string }) => (
  <div className="min-w-0">
    <p className="mb-1 text-sm font-semibold text-nova-text-dim">{title}</p>
    <div className="max-h-64 overflow-y-auto rounded-md bg-nova-bg p-3 text-sm"><Markdown body={body} /></div>
  </div>
)
