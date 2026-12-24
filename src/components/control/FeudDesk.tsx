'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Radio, Save } from 'lucide-react'
import { saveQuestions } from '@/actions/feud'
import { Button, cn } from '@/components/ui/Button'
import { writeQuestions, type Question } from '@/lib/feud'

const goLive = () => window.open('/admin/reverse-feud/live', 'nova-feud-live', 'popup,width=1280,height=720')

/** The answers to read along with, numbered like the tiles on the board, and the box to change them. */
export function FeudDesk({ questions }: { questions: Question[] }) {
  const router = useRouter()
  const [text, setText] = useState(() => writeQuestions(questions))
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null)
  const [busy, start] = useTransition()

  const save = () => { setNote(null); start(async () => {
    const { error } = await saveQuestions(text).catch(() => ({ error: 'The internet connection broke. Try again' }))
    setNote(error ? { bad: true, text: error } : { bad: false, text: 'The questions are saved. If the board is open, press Go Live again to load them.' })
    if (!error) router.refresh()
  }) }

  return (
    <div className="flex flex-col gap-6">
      {questions.length > 0 && (
        <section className="slab p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl">Questions and answers</h2>
            <Button variant="danger" icon={<Radio size={16} />} onClick={goLive}>Go Live</Button>
          </div>
          <p className="mt-1 text-sm text-nova-text-dim">The numbers are the same as on the board. Keep this list on your phone or on paper while you present.</p>
          <ol className="mt-3 divide-y divide-nova-ink/10">
            {questions.map((q, i) => (
              <li key={i} className="py-4">
                <h3 className="font-bold">{i + 1}. {q.solution}</h3>
                <ol className="mt-2 list-decimal pl-8">{q.problems.map((p, n) => <li key={n}>{p}</li>)}</ol>
              </li>
            ))}
          </ol>
        </section>
      )}

      <details className="slab p-5 sm:p-6" open={!questions.length}>
        <summary className="cursor-pointer font-display text-2xl">Change the questions</summary>
        <p className="mt-2 text-sm text-nova-text-dim">Write the solution on one line. Below it, write each problem on its own line, starting with a dash (-). The order here is the order in the game.</p>
        <textarea className="nova-input mt-3 min-h-[420px] text-base" value={text} onChange={(e) => setText(e.target.value)} aria-label="Questions" />
        <div className="mt-3"><Button icon={<Save size={16} />} loading={busy} onClick={save}>Save questions</Button></div>
      </details>
      {note && <p role={note.bad ? 'alert' : 'status'} className={cn('rounded-md p-3 text-sm font-semibold', note.bad ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-900')}>{note.text}</p>}
    </div>
  )
}
