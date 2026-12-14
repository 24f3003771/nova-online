import { fromMarkdown } from 'mdast-util-from-markdown'
import { tableText, toBlocks } from './document'

/**
 * Between the stored text of a section (markdown) and the writing window (Tiptap's JSON).
 * Markdown has no underline, strikethrough or highlight, so those are kept as <u>, <s> and <mark>. No other HTML is ever read.
 */
export type Rich = { type: string; attrs?: Record<string, any>; content?: Rich[]; text?: string; marks?: { type: string; attrs?: Record<string, any> }[] }

const TAGS: Record<string, string> = { u: 'underline', s: 'strike', mark: 'highlight', strong: 'bold', em: 'italic' }

/** Turns `<u>`, text, `</u>` next to each other into one node with the text inside. Tags without a partner stay plain text. */
export function pairTags(nodes: any[]): any[] {
  const out: any[] = []
  for (const node of nodes) {
    const [, closing, tag] = (node.type === 'html' && node.value.match(/^<(\/?)(u|s|mark|strong|em)>$/)) || []
    if (tag && closing) {
      const at = out.map((n) => n.type === 'html' && n.value === `<${tag}>`).lastIndexOf(true)
      if (at >= 0) { out.push({ type: TAGS[tag], data: { hName: tag }, children: out.splice(at).slice(1) }); continue }
    }
    out.push(node.children ? { ...node, children: pairTags(node.children) } : node)
  }
  return out
}
/** The same for react-markdown, which shows what was written. */
export const showTags = () => (tree: any) => { tree.children = pairTags(tree.children) }

/** A web address, without the sign that ends the sentence or the bold around it. */
const ADDRESS = /https?:\/\/[^\s<>]*[^\s<>*_`.,;:!?()[\]'"|\\]/
/** A web address on its own becomes a link. */
export const linkAddresses = (text: string) => text.replace(new RegExp(`(^|\\s)(${ADDRESS.source})`, 'g'), '$1<$2>')

// ───────── Stored text → window ─────────

const squeeze = (nodes: Rich[]) => nodes.filter((n) => n.type !== 'text' || n.text)

function words(nodes: any[], marks: NonNullable<Rich['marks']>, inList: boolean): Rich[] {
  const text = (value: string, more = marks): Rich => ({ type: 'text', text: value, ...(more.length ? { marks: more } : {}) })
  const inside = (node: any, type: string, attrs?: Record<string, any>) => words(node.children, marks.some((m) => m.type === type) ? marks : [...marks, { type, ...(attrs ? { attrs } : {}) }], inList)
  return squeeze(nodes.flatMap((node): Rich[] => {
    switch (node.type) {
      // A new line inside a paragraph is shown as one. Inside a list it is only a space.
      case 'text': return inList ? [text(node.value.replace(/\n/g, ' '))] : node.value.split('\n').flatMap((line: string, i: number) => [...(i ? [{ type: 'hardBreak' }] : []), text(line)])
      case 'break': return [{ type: 'hardBreak' }]
      case 'strong': return inside(node, 'bold')
      case 'emphasis': return inside(node, 'italic')
      case 'bold': case 'italic': case 'underline': case 'strike': case 'highlight': return inside(node, node.type)
      case 'link': return inside(node, 'link', { href: node.url })
      case 'inlineCode': return [text(node.value, [{ type: 'code' }])]
      case 'image': return [text(`![${node.alt ?? ''}](${node.url})`)]
      default: return node.children ? words(node.children, marks, inList) : [text(node.value ?? '')]
    }
  }))
}

function blocks(nodes: any[], inList = false): Rich[] {
  return nodes.flatMap((node): Rich[] => {
    switch (node.type) {
      case 'paragraph': return [{ type: 'paragraph', content: words(node.children, [], inList) }]
      case 'heading': return [{ type: 'heading', attrs: { level: node.depth }, content: words(node.children, [], true) }]
      case 'list': return [{ type: node.ordered ? 'orderedList' : 'bulletList', ...(node.ordered ? { attrs: { start: node.start ?? 1 } } : {}), content: node.children.map((item: any) => {
        const content = blocks(item.children, true)
        return { type: 'listItem', content: content[0]?.type === 'paragraph' ? content : [{ type: 'paragraph' }, ...content] }
      }) }]
      case 'blockquote': return [{ type: 'blockquote', content: node.children.length ? blocks(node.children, inList) : [{ type: 'paragraph' }] }]
      case 'code': return [{ type: 'codeBlock', ...(node.value ? { content: [{ type: 'text', text: node.value }] } : {}) }]
      case 'thematicBreak': return [{ type: 'horizontalRule' }]
      case 'definition': return [{ type: 'paragraph', content: [{ type: 'text', text: `[${node.label}]: ${node.url}` }] }]
      default: return [{ type: 'paragraph', content: words([{ ...node, type: 'text' }], [], inList) }]
    }
  })
}

const read = (text: string, inList = false) => blocks(pairTags(fromMarkdown(linkAddresses(text)).children), inList)
/** Cells hold one line, so "1. Speed" or "- 5" is never a list there. */
export const cellText = (cell: string) => atStart(cell.replace(/<br\s*\/?>/gi, ', ').trim())

export function toRich(body: string): Rich {
  const content = toBlocks(body).flatMap((block): Rich[] => {
    if (block.type === 'text') return read(block.text)
    return [{ type: 'table', content: block.rows.map((row, r) => ({
      type: 'tableRow', content: row.map((cell) => ({ type: r ? 'tableCell' : 'tableHeader', content: cell ? read(cellText(cell), true) : [{ type: 'paragraph' }] })),
    })) }]
  })
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

// ───────── Window → stored text ─────────

/** Characters that would mean something to markdown, where they would. */
const quiet = (text: string) => text
  .replace(/\\(?=[!-/:-@[-`{-~]|$)/g, '\\\\').replace(/[*`]/g, '\\$&').replace(/(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])/g, '\\_')
  .replace(/<(?=[A-Za-z/!?])/g, '\\<').replace(/[[\]]/g, '\\$&').replace(/&(?=#?\w+;)/g, '\\&')
/** Web addresses stay readable, and go between < and > where markdown would trip over them. */
const plain = (text: string, before: string, inLink: boolean) => inLink ? quiet(text).replace(/(https?):(?=\/\/)/g, '$1\\:') : text.split(new RegExp(`(${ADDRESS.source})`)).map((part, i, all) =>
  (i % 2 === 0 ? quiet(part) : (i > 1 || all[0] ? /\s$/.test(all[i - 1]) : blank(before)) && !/[*\\`[\]&]|(?<![A-Za-z0-9])_/.test(part) ? part : `<${part}>`)).join('')
/** The same for what only counts at the start of a line. */
const atStart = (line: string) => line.replace(/^(\s*)([-+>]|#{1,6})(?=\s|$|>)/, '$1\\$2').replace(/^(\s*\d{1,9})([.)])(?=\s|$)/, '$1\\$2').replace(/^(\s*)(>|={1,}\s*$|-[-\s]*$|~~~)/, '$1\\$2')

const MARKS: [string, string, string][] = [['highlight', '<mark>', '</mark>'], ['underline', '<u>', '</u>'], ['strike', '<s>', '</s>'], ['bold', '**', '<strong>'], ['italic', '*', '<em>']]
const has = (node: Rich | undefined, type: string) => node?.marks?.find((m) => m.type === type)
const without = (node: Rich, type: string): Rich => ({ ...node, marks: node.marks?.filter((m) => m.type !== type) })
const blank = (ch: string) => !ch || /\s/.test(ch)
const SIGNS = new RegExp('[\\p{P}\\p{S}]', 'u')
const sign = (ch: string) => SIGNS.test(ch)

function line(nodes: Rich[], lineBreak: string, before = '', after = '', inLink = false): string {
  let out = ''
  for (let i = 0; i < nodes.length; ) {
    const node = nodes[i]
    if (node.type === 'hardBreak') { out = out.replace(/[ \t]+$/, '') + lineBreak; i++; continue }
    if (node.type !== 'text') { out += line(node.content ?? [], lineBreak, out.slice(-1) || before, '', inLink); i++; continue }
    const link = has(node, 'link')
    const type = link ? 'link' : MARKS.find(([name]) => has(node, name))?.[0]
    if (!type) {
      const value = node.text ?? ''
      out += has(node, 'code') ? (value.includes('`') ? `\`\` ${value} \`\`` : `\`${value}\``) : plain(value, out.slice(-1) || before, inLink)
      i++; continue
    }
    let end = i + 1
    while (end < nodes.length && has(nodes[end], type) && (!link || has(nodes[end], 'link')!.attrs?.href === link.attrs?.href)) end++
    let run = nodes.slice(i, end).map((n) => without(n, type))
    i = end
    const raw = run.map((n) => n.text ?? ' ').join('')
    if (!raw.trim()) { out += line(run, lineBreak, out.slice(-1) || before); continue }
    // Spaces and new lines at the edge go outside, or the marks would not count.
    const first = run.findIndex((n) => n.text?.trim()), last = run.length - 1 - [...run].reverse().findIndex((n) => n.text?.trim())
    const head = run.slice(0, first), tail = run.slice(last + 1)
    run = run.slice(first, last + 1)
    const lead = run[0].text!.match(/^\s*/)![0], trail = run[run.length - 1].text!.match(/\s*$/)![0]
    run[0] = { ...run[0], text: run[0].text!.slice(lead.length) }
    run[run.length - 1] = { ...run[run.length - 1], text: run[run.length - 1].text!.replace(/\s+$/, '') }
    out += line(head, lineBreak) + lead
    const prev = out.slice(-1) || before
    const next = trail || (tail.length ? ' ' : '') || nodes[i]?.text?.[0] || (nodes[i] ? ' ' : after)
    if (link) {
      if (out.endsWith('!')) out = `${out.slice(0, -1)}\\!` // or it would be a picture
      const href = String(link.attrs?.href ?? '')
      if (raw.trim().replace(/\/$/, '') === href.replace(/\/$/, '') && /^https?:\/\/[^\s<>]+$/.test(href) && run.every((n) => !n.marks?.length)) out += blank(prev) && blank(next) && plain(href, '', false) === href ? href : `<${href}>`
      else out += `[${line(run, ' ', '[', ']', true)}](<${href.replace(/[<>\s\\]/g, encodeURIComponent)}>)`
    } else {
      const [, open, close] = MARKS.find(([name]) => name === type)!
      const stars = open[0] === '*'
      const content = line(run, lineBreak, stars ? '*' : '>', stars ? '*' : '<', inLink)
      const beside = nodes[i] && !trail && !tail.length && (has(nodes[i], 'bold') || has(nodes[i], 'italic'))
      const safe = prev !== '*' && after !== '*' && before !== '*' && !beside && (blank(prev) || sign(prev) || !sign(content[0])) && (blank(next) || sign(next) || !sign(content.slice(-1))) && content[0] !== '*' && content.slice(-1) !== '*'
      out += !stars ? open + content + close : safe ? open + content + open : `${close}${content}${close.replace('<', '</')}`
    }
    out += trail + line(tail, lineBreak)
  }
  return out
}

const indent = (text: string, by: string) => text.split('\n').map((l, i) => (i && l ? by + l : l)).join('\n')
const paragraph = (node: Rich, lineBreak: string) => line(node.content ?? [], '\n').split('\n').map((l) => atStart(l.trim())).filter(Boolean).join(lineBreak)
const cell = (node: Rich): string => (node.content ?? []).map((n) => (n.type === 'paragraph' || n.type === 'heading' ? line(n.content ?? [], ' ') : n.type === 'text' ? plain(n.text ?? '', '', false) : cell(n))).map((t) => t.trim()).filter(Boolean).join(' ')

function write(nodes: Rich[], inList = false): string {
  const out: string[] = []
  let was = '', marker = '-', dot = '.'
  for (const node of nodes) {
    const kids = node.content ?? []
    let text = ''
    switch (node.type) {
      case 'heading': text = line(kids, ' ').trim().replace(/(^|\s)(#+)$/, '$1\\$2'); if (text) text = `${'#'.repeat(node.attrs?.level ?? 3)} ${text}`; break
      case 'bulletList': case 'orderedList': {
        // Two lists in a row need different signs, or they would be read as one
        marker = was === 'bulletList' && marker === '-' ? '*' : '-'
        dot = was === 'orderedList' && dot === '.' ? ')' : '.'
        const start = node.attrs?.start ?? 1
        text = kids.map((item) => write(item.content ?? [], true)).filter(Boolean).map((item, i) => {
          const sign = node.type === 'bulletList' ? `${marker} ` : `${start + i}${dot} `
          return sign + indent(item, ' '.repeat(sign.length))
        }).join('\n')
        break
      }
      case 'blockquote': text = write(kids, inList).split('\n').map((l) => `> ${l}`.trimEnd()).join('\n'); if (text === '>') text = ''; break
      case 'codeBlock': { const code = kids.map((k) => k.text ?? '').join(''); const fence = '`'.repeat(Math.max(3, ...(code.match(/`+/g) ?? []).map((t) => t.length + 1))); text = code && `${fence}\n${code}\n${fence}`; break }
      case 'horizontalRule': text = '---'; break
      case 'table': {
        const rows = kids.map((row) => (row.content ?? []).flatMap((c) => [cell(c), ...Array(Math.max(0, (c.attrs?.colspan ?? 1) - 1)).fill('')]))
        const width = Math.max(...rows.map((row) => row.length))
        if (rows.some((row) => row.some(Boolean))) text = tableText(rows.map((row) => [...row, ...Array(width - row.length).fill('')]))
        break
      }
      default: text = paragraph(node, inList ? '\\\n' : '\n')
    }
    if (!text) continue
    if (out.length) out.push(inList && node.type.endsWith('List') && was === 'paragraph' ? '\n' : '\n\n')
    out.push(text)
    was = node.type
  }
  return out.join('')
}

export const fromRich = (doc: Rich) => write(doc.content ?? [])
