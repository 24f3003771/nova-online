'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { ChevronLeft, ChevronRight, Eye, Radio, RotateCcw, Save, Timer, X } from 'lucide-react'
import { saveQuestions } from '@/actions/feud'
import { Button, cn } from '@/components/ui/Button'
import { followShow, keepShow, readShow, START, writeQuestions, type Question, type Show } from '@/lib/feud'

const goLive = () => window.open('/admin/reverse-feud/live', 'nova-feud-live', 'popup,width=1280,height=720')

/** What the host sees: the question, all its answers, and the buttons that run the live board. */
export function FeudDesk({ questions }: { questions: Question[] }) {
  const router = useRouter()
  const [show, setShow] = useState<Show>(START)
  const [text, setText] = useState(() => writeQuestions(questions))
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null)
  const [busy, start] = useTransition()
  const at = Math.min(show.at, questions.length)
  const question = questions[at]

  useEffect(() => { setShow(readShow()); return followShow(setShow) }, [])
  const change = (next: Partial<Show>) => { const now = { ...show, ...next }; setShow(now); keepShow(now) }
  const goTo = (next: number) => change({ at: next, open: [], wrong: 0, ends: null })
  const flip = (i: number) => change({ open: show.open.includes(i) ? show.open.filter((n) => n !== i) : [...show.open, i] })

  const save = () => { setNote(null); start(async () => {
    const { error } = await saveQuestions(text).catch(() => ({ error: 'The internet connection broke. Try again' }))
    setNote(error ? { bad: true, text: error } : { bad: false, text: 'The questions are saved. If the live board is open, press Go Live again to load them.' })
    if (!error) router.refresh()
  }) }

  return (
    <div className="flex flex-col gap-6">
      {questions.length > 0 && (
        <section className="slab p-5 sm:p-6" aria-label="The game">
          <div className="flex flex-wrap items-center gap-3">
            <p className="rounded-full bg-nova-bg px-4 py-2 text-sm font-bold">{at < 0 ? 'Title screen' : question ? `Question ${at + 1} of ${questions.length}` : 'Goodbye screen'}</p>
            <Button className="ml-auto" variant="danger" icon={<Radio size={16} />} onClick={goLive}>Go Live</Button>
          </div>

          {question ? (
            <>
              <h2 className="mt-5 text-xl font-bold">{question.solution}</h2>
              <p className="mt-1 text-sm text-nova-text-dim">When someone guesses a problem, press it and it turns over on the board. Press it again to hide it.</p>
              <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                {question.problems.map((problem, i) => {
                  const open = show.open.includes(i)
                  return (
                    <li key={i}>
                      <button type="button" aria-pressed={open} onClick={() => flip(i)} className={cn('flex min-h-[52px] w-full items-center gap-3 rounded-md border px-4 py-2 text-left font-semibold', open ? 'border-green-700 bg-green-100 text-green-900' : 'border-nova-ink/20 bg-white hover:bg-nova-bg')}>
                        <span className="text-lg font-bold">{i + 1}</span><span className="flex-1">{problem}</span>{open && <span className="text-sm">Shown</span>}
                      </button>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="outline" icon={<X size={16} />} onClick={() => change({ wrong: show.wrong + 1 })}>Not on the board</Button>
                <Button variant="outline" icon={<Timer size={16} />} onClick={() => change({ ends: show.ends ? null : Date.now() + 120_000 })}>{show.ends ? 'Take the timer away' : 'Start 2 minutes'}</Button>
                <Button variant="outline" icon={<Eye size={16} />} disabled={show.open.length === question.problems.length} onClick={() => change({ open: question.problems.map((_, i) => i), ends: null })}>Show all</Button>
              </div>
            </>
          ) : <p className="mt-5 font-semibold">{at < 0 ? 'The board shows the name of the game. Press Next for the first question.' : 'That was the last question. The board says thank you.'}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-nova-ink/10 pt-4">
            <Button variant="ghost" icon={<ChevronLeft size={16} />} disabled={at < 0} onClick={() => goTo(at - 1)}>Back</Button>
            <Button icon={<ChevronRight size={16} />} disabled={at >= questions.length} onClick={() => goTo(at + 1)}>Next</Button>
            <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">Go to
              <select className="nova-input min-w-0 flex-1" value={at} onChange={(e) => goTo(Number(e.target.value))}>
                <option value={-1}>Title screen</option>
                {questions.map((q, i) => <option key={i} value={i}>{i + 1}. {q.solution}</option>)}
                <option value={questions.length}>Goodbye screen</option>
              </select>
            </label>
            <Button variant="ghost" icon={<RotateCcw size={16} />} onClick={() => goTo(-1)}>Start again</Button>
          </div>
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
