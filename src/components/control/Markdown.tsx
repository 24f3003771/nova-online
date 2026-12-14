import ReactMarkdown from 'react-markdown'
import { toBlocks } from '@/lib/control/document'

/** A section's text, for reading. Tables are drawn here, everything else by react-markdown, which never runs HTML. */
export function Markdown({ body }: { body: string }) {
  return (
    <div className="flex flex-col gap-4 break-words leading-relaxed [&_a]:font-semibold [&_a]:text-nova-primary [&_a]:underline [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_h4]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:whitespace-pre-line [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6">
      {toBlocks(body).map((block, i) => block.type === 'text' ? (
        <div key={i} className="flex flex-col gap-3">
          <ReactMarkdown components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>, img: ({ alt }) => <>{alt}</> }}>
            {block.text.replace(/(^|\s)(https?:\/\/[^\s<>]+)/g, '$1<$2>')}
          </ReactMarkdown>
        </div>
      ) : (
        <div key={i} className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead><tr>{block.rows[0].map((cell, c) => <th key={c} className="border border-nova-ink/20 bg-nova-bg px-3 py-2 font-bold">{strip(cell)}</th>)}</tr></thead>
            <tbody>{block.rows.slice(1).map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c} className="border border-nova-ink/20 px-3 py-2 align-top">{strip(cell)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

const strip = (cell: string) => cell.replace(/\*\*|__/g, '').replace(/<br\s*\/?>/gi, ', ')
