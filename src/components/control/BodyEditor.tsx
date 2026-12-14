'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { toBlocks, toBody, type Block } from '@/lib/control/document'

/** Writes one section: text in text boxes, tables like a small sheet. Starts from `body` once; give it a new key to start again. */
export function BodyEditor({ body, label, onChange }: { body: string; label: string; onChange: (body: string) => void }) {
  const [blocks, setBlocks] = useState<Block[]>(() => { const all = toBlocks(body); return all.length ? all : [{ type: 'text', text: '' }] })
  const save = (next: Block[]) => { setBlocks(next); onChange(toBody(next)) }
  const put = (i: number, block: Block | null) => save(block ? blocks.map((b, j) => (j === i ? block : b)) : blocks.filter((_, j) => j !== i))

  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, i) => block.type === 'text' ? (
        <textarea key={i} aria-label={`${label}, text`} value={block.text} rows={Math.min(22, Math.max(4, block.text.split('\n').length + 1 + Math.floor(block.text.length / 90)))}
          onChange={(e) => put(i, { type: 'text', text: e.target.value })} className="nova-input resize-y leading-relaxed" />
      ) : (
        <Sheet key={i} label={label} rows={block.rows} onChange={(rows) => put(i, rows ? { type: 'table', rows } : null)} />
      ))}
      {blocks[blocks.length - 1]?.type !== 'text' && <Button variant="ghost" size="sm" className="min-h-[44px] self-start" icon={<Plus size={14} />} onClick={() => save([...blocks, { type: 'text', text: '' }])}>Text below the table</Button>}
      <details className="text-sm">
        <summary className="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-nova-text-dim">Bold, lists and tables</summary>
        <p>**Two stars** make text bold. A dash at the start of a line makes a list. ### makes a small heading.</p>
        <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Plus size={14} />} onClick={() => save([...blocks, { type: 'table', rows: [['Heading 1', 'Heading 2'], ['', '']] }])}>Add a table</Button>
      </details>
    </div>
  )
}

function Sheet({ rows, label, onChange }: { rows: string[][]; label: string; onChange: (rows: string[][] | null) => void }) {
  const width = rows[0].length
  return (
    <div className="rounded-md border-2 border-nova-ink/15 p-2">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c} className="min-w-[110px] border border-nova-ink/15 p-0">
                    <input value={cell} aria-label={`${label}, row ${r + 1}, column ${c + 1}`} onChange={(e) => onChange(rows.map((x, i) => (i === r ? x.map((y, j) => (j === c ? e.target.value : y)) : x)))}
                      className={`min-h-[44px] w-full px-3 outline-none focus:bg-nova-bg ${r === 0 ? 'bg-nova-bg font-bold' : 'bg-white'}`} />
                  </td>
                ))}
                <td className="w-11 p-0">
                  {r > 0 && <button type="button" aria-label={`Remove row ${r + 1}`} onClick={() => onChange(rows.filter((_, i) => i !== r))} className="grid h-11 w-11 place-items-center text-nova-text-dim hover:text-red-700"><X size={16} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-start">
        <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Plus size={14} />} onClick={() => onChange([...rows, Array(width).fill('')])}>Row</Button>
        <details className="text-sm">
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center px-4 font-semibold text-nova-text-dim">Change columns</summary>
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => onChange(rows.map((row) => [...row, '']))}>Add a column</Button>
          {width > 1 && <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => { if (!rows.some((row) => row[width - 1]) || window.confirm('Remove the last column and what is in it?')) onChange(rows.map((row) => row.slice(0, -1))) }}>Remove the last one</Button>}
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => { if (window.confirm('Remove this table?')) onChange(null) }}>Remove the table</Button>
        </details>
      </div>
    </div>
  )
}
