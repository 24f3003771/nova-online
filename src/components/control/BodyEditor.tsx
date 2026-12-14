'use client'

import { useState } from 'react'
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react'
import { Bold, Highlighter, IndentDecrease, IndentIncrease, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, RemoveFormatting, Strikethrough, Table2, Underline, Undo2, type LucideIcon } from 'lucide-react'
import { Button, cn } from '@/components/ui/Button'
import { fromRich, toRich, type Rich } from '@/lib/control/rich'
import { richExtensions } from '@/lib/control/richExtensions'

const LOOK = `min-h-[220px] px-4 py-4 leading-relaxed outline-none [&>*+*]:mt-3 [&_a]:font-semibold [&_a]:text-nova-primary [&_a]:underline
  [&_blockquote]:border-l-4 [&_blockquote]:border-nova-ink/20 [&_blockquote]:pl-4 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_h4]:font-bold
  [&_hr]:border-nova-ink/20 [&_li]:mt-1 [&_mark]:bg-yellow-200 [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6
  [&_.tableWrapper]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_td]:min-w-[110px] [&_td]:border [&_td]:border-nova-ink/20 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top
  [&_th]:min-w-[110px] [&_th]:border [&_th]:border-nova-ink/20 [&_th]:bg-nova-bg [&_th]:px-3 [&_th]:py-2 [&_.selectedCell]:bg-nova-primary/10`.replace(/\s+/g, ' ')
const LOOKS_WRITTEN = /\*\*\S|^#{1,6} |^\s*[-*] |^\s*\|.*\|\s*$/m

/** Text copied from Google Docs, Word or a web page. */
function tidy(html: string) {
  const page = new DOMParser().parseFromString(html, 'text/html')
  // Google Docs wraps everything in a bold tag that is not bold
  page.querySelectorAll('b').forEach((b) => { if (/^(normal|400)$/.test(b.style.fontWeight)) b.replaceWith(...Array.from(b.childNodes)) })
  // Joined cells cannot be kept, so the rest of their place becomes empty cells
  page.querySelectorAll('tr').forEach((row) => {
    for (const cell of Array.from(row.cells)) {
      const [wide, high] = [Math.min(cell.colSpan, 20), Math.min(cell.rowSpan || 1, 200)]
      cell.removeAttribute('colspan'); cell.removeAttribute('rowspan')
      for (let i = 1; i < wide; i++) cell.after(page.createElement('td'))
      let below = row.nextElementSibling as HTMLTableRowElement | null
      for (let i = 1; i < high && below; i++, below = below.nextElementSibling as HTMLTableRowElement | null)
        for (let j = 0; j < wide; j++) below.insertBefore(page.createElement('td'), below.cells[cell.cellIndex] ?? null)
    }
  })
  return page.body.innerHTML
}

/** Writes one section, as in Word or Google Docs. Starts from `body` once; give it a new key to start again. */
export default function BodyEditor({ body, label, onChange }: { body: string; label: string; onChange: (body: string) => void }) {
  const editor = useEditor({
    extensions: richExtensions,
    content: toRich(body),
    immediatelyRender: false,
    editorProps: {
      attributes: { class: LOOK, role: 'textbox', 'aria-multiline': 'true', 'aria-label': label },
      transformPastedHTML: tidy,
      // An answer copied from ChatGPT as plain text, with its ** and |
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain') ?? ''
        if (event.clipboardData?.getData('text/html') || !LOOKS_WRITTEN.test(text)) return false
        const node = view.state.schema.nodeFromJSON(toRich(text))
        view.dispatch(view.state.tr.replaceSelection(node.slice(0, node.content.size)).scrollIntoView())
        return true
      },
    },
    onUpdate: ({ editor: now }) => onChange(fromRich(now.getJSON() as Rich)),
  })
  if (!editor) return <div className="nova-input min-h-[280px]" />
  return (
    <div className="rounded-md border-2 border-nova-ink/15 bg-white focus-within:border-nova-primary">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  const [link, setLink] = useState<string | null>(null)
  const now = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      heading: [1, 2, 3].some((level) => e.isActive('heading', { level })) ? '3' : e.isActive('heading') ? '4' : '0',
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'), highlight: e.isActive('highlight'),
      bullets: e.isActive('bulletList'), numbers: e.isActive('orderedList'), quote: e.isActive('blockquote'), link: e.isActive('link'), table: e.isActive('table'),
      undo: e.can().undo(), redo: e.can().redo(), deeper: e.can().sinkListItem('listItem'), higher: e.can().liftListItem('listItem'),
    }),
  })
  const run = () => editor.chain().focus()
  const tool = (name: string, Icon: LucideIcon, act: () => void, on?: boolean, can = true) => (
    <button key={name} type="button" title={name} aria-label={name} aria-pressed={on} disabled={!can} onMouseDown={(e) => e.preventDefault()} onClick={act}
      className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-nova-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-nova-primary disabled:opacity-30 sm:h-9 sm:w-9', on && 'bg-nova-primary/15 text-nova-primary')}><Icon size={17} aria-hidden="true" /></button>
  )
  const gap = <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-nova-ink/15" />
  const setAddress = () => {
    const said = (link ?? '').trim()
    const href = !said ? '' : /^(https?:\/\/|mailto:)/i.test(said) ? said : /^[^\s@/]+@[^\s@/]+$/.test(said) ? `mailto:${said}` : `https://${said}`
    if (!href) run().extendMarkRange('link').unsetLink().run()
    else if (editor.state.selection.empty && !now.link) run().insertContent({ type: 'text', text: said, marks: [{ type: 'link', attrs: { href } }] }).run()
    else run().extendMarkRange('link').setLink({ href }).run()
    setLink(null)
  }
  return (
    <div className="sticky top-14 z-10 rounded-t-md border-b border-nova-ink/15 bg-white md:top-0">
      <div role="group" aria-label="Formatting" className="flex items-center overflow-x-auto p-1 sm:flex-wrap">
        {tool('Undo', Undo2, () => run().undo().run(), undefined, now.undo)}
        {tool('Redo', Redo2, () => run().redo().run(), undefined, now.redo)}
        {gap}
        <select aria-label="Text style" value={now.heading} disabled={now.table} onChange={(e) => { const level = Number(e.target.value); if (level) run().setHeading({ level: level as 3 | 4 }).run(); else run().setParagraph().run() }}
          className="h-11 shrink-0 rounded-md bg-transparent px-2 text-sm font-semibold hover:bg-nova-bg disabled:opacity-30 sm:h-9">
          <option value="0">Normal text</option><option value="3">Heading</option><option value="4">Small heading</option>
        </select>
        {gap}
        {tool('Bold', Bold, () => run().toggleBold().run(), now.bold)}
        {tool('Italic', Italic, () => run().toggleItalic().run(), now.italic)}
        {tool('Underline', Underline, () => run().toggleUnderline().run(), now.underline)}
        {tool('Strikethrough', Strikethrough, () => run().toggleStrike().run(), now.strike)}
        {tool('Highlight', Highlighter, () => run().toggleHighlight().run(), now.highlight)}
        {tool('Link', Link2, () => setLink(link === null ? editor.getAttributes('link').href ?? '' : null), now.link)}
        {gap}
        {tool('Bullet list', List, () => run().toggleBulletList().run(), now.bullets, !now.table)}
        {tool('Numbered list', ListOrdered, () => run().toggleOrderedList().run(), now.numbers, !now.table)}
        {tool('Move left', IndentDecrease, () => run().liftListItem('listItem').run(), undefined, now.higher)}
        {tool('Move right', IndentIncrease, () => run().sinkListItem('listItem').run(), undefined, now.deeper)}
        {gap}
        {tool('Quote', Quote, () => run().toggleBlockquote().run(), now.quote, !now.table)}
        {tool('Line across the page', Minus, () => run().setHorizontalRule().run(), undefined, !now.table)}
        {tool('Table', Table2, () => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), now.table, !now.table && !now.bullets && !now.numbers && !now.quote)}
        {tool('Clear formatting', RemoveFormatting, () => run().unsetAllMarks().run())}
      </div>
      {link !== null && (
        <div className="flex flex-wrap items-center gap-2 border-t border-nova-ink/10 p-2">
          <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} aria-label="Address of the link" placeholder="https://"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setAddress() } if (e.key === 'Escape') { setLink(null); editor.commands.focus() } }} className="nova-input min-h-[44px] min-w-[200px] flex-1 !py-2" />
          <Button size="sm" className="min-h-[44px]" onClick={setAddress}>{link.trim() || !now.link ? 'Add link' : 'Remove link'}</Button>
        </div>
      )}
      {now.table && (
        <div role="group" aria-label="Table" className="flex items-center overflow-x-auto border-t border-nova-ink/10 px-1">
          {([
            ['Add row', () => run().addRowAfter().run()], ['Add column', () => run().addColumnAfter().run()],
            ['Delete row', () => run().deleteRow().run()], ['Delete column', () => run().deleteColumn().run()], ['Delete table', () => run().deleteTable().run()],
          ] as const).map(([name, act]) => (
            <button key={name} type="button" onMouseDown={(e) => e.preventDefault()} onClick={act} className={cn('min-h-[44px] shrink-0 rounded-md px-3 text-sm font-semibold hover:bg-nova-bg sm:min-h-[36px]', name.startsWith('Delete') && 'text-red-700')}>{name}</button>
          ))}
        </div>
      )}
    </div>
  )
}
