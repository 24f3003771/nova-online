import { Extension } from '@tiptap/core'
import { Highlight } from '@tiptap/extension-highlight'
import { TableKit } from '@tiptap/extension-table'
import StarterKit from '@tiptap/starter-kit'

const INSIDE = '(paragraph | heading | bulletList | orderedList | blockquote | codeBlock | horizontalRule)'

/** A table stands on its own: the stored text has no way to write one inside a list, a quote or another table. */
const Limits = Extension.create({
  name: 'limits',
  extendNodeSchema(extension) {
    if (extension.name === 'listItem') return { content: `paragraph ${INSIDE}*` }
    if (extension.name === 'blockquote') return { content: `${INSIDE}+` }
    if (extension.name === 'tableCell' || extension.name === 'tableHeader') return { content: 'paragraph+' }
    return {}
  },
})

/** In a table, Enter goes to the next cell, like Tab. A cell holds one line. */
const Cells = Extension.create({
  name: 'cells',
  priority: 1000,
  addKeyboardShortcuts() {
    const next = () => this.editor.isActive('table') && (this.editor.commands.goToNextCell() || this.editor.chain().addRowAfter().goToNextCell().run() || true)
    return { Enter: next, 'Shift-Enter': next, 'Mod-Enter': next }
  },
})

export const richExtensions = [
  StarterKit.configure({ link: { openOnClick: false, autolink: true, defaultProtocol: 'https', protocols: ['http', 'https', 'mailto'] } }),
  Highlight,
  TableKit.configure({ table: { resizable: false } }),
  Limits,
  Cells,
]
