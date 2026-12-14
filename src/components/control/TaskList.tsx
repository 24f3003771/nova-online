'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Pencil, Plus } from 'lucide-react'
import { deleteTask, saveTask, setTaskStatus, type TaskForm } from '@/actions/control'
import { Button, cn } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { sectionOfTask, sectionTitle } from '@/lib/control/document'
import { DEPARTMENTS, STATUSES, type Choices, type Department, type Status, type TaskView } from '@/lib/control/types'
import { eventWhen } from '@/lib/utils/dateUtils'

const STATUS_STYLE: Record<Status, string> = {
  todo: 'border-nova-ink/20 bg-white text-nova-text',
  doing: 'border-blue-300 bg-blue-50 text-blue-900',
  stuck: 'border-red-300 bg-red-50 text-red-900',
  done: 'border-green-300 bg-green-50 text-green-900',
}

const toForm = (task: TaskView): TaskForm => ({
  id: task.id, version: task.version, title: task.title, details: task.details ?? '', department: task.department, event_id: task.event_id ?? '', owner_id: task.owner_id ?? '', due: task.due ?? '',
})

export function TaskList({ tasks, today, choices, eventId = null, empty, addLabel = 'New task', hideOwner, hideEvent }: {
  tasks: TaskView[]
  today: string
  choices: Choices
  /** Tasks added here belong to this event. */
  eventId?: string | null
  empty: string
  addLabel?: string
  hideOwner?: boolean
  hideEvent?: boolean
}) {
  const [form, setForm] = useState<TaskForm | null>(null)
  const [stuck, setStuck] = useState<TaskView | null>(null)
  const [error, setError] = useState('')
  const [busy, startTransition] = useTransition()

  const run = (step: () => Promise<{ error?: string }>, after?: () => void) => {
    setError('')
    startTransition(async () => {
      const { error: message } = await step()
      if (message) setError(message)
      else after?.()
    })
  }
  const open = (next: TaskForm | null) => { setError(''); setForm(next) }

  return (
    <div>
      {error && !form && !stuck && <p role="alert" className="mb-3 rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
      {tasks.length === 0 ? <p className="py-4 text-nova-text-dim">{empty}</p> : (
        <ul className={cn('divide-y divide-nova-ink/10', busy && 'opacity-70')}>
          {tasks.map((task) => {
            const section = task.event_id && sectionOfTask(task.template_key)
            const late = task.status !== 'done' && !!task.due && task.due < today
            return (
              <li key={task.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-[200px] flex-1">
                  <p className={cn('font-semibold leading-snug', task.status === 'done' && 'text-nova-text-dim line-through')}>{task.title}</p>
                  <p className="mt-0.5 text-sm text-nova-text-dim">
                    {[!hideEvent && task.event, DEPARTMENTS[task.department], !hideOwner && (task.owner ?? 'Nobody owns this yet')].filter(Boolean).join(' · ')}
                  </p>
                  {task.status === 'stuck' && task.stuck_reason && <p className="mt-0.5 text-sm font-medium text-red-800">{task.stuck_reason}</p>}
                  {task.details && <p className="mt-0.5 whitespace-pre-line text-sm">{task.details}</p>}
                  {section && <Link href={`/admin/control/events/${task.event_id}?section=${section}#document`} className="inline-block py-1 text-sm font-semibold text-nova-primary hover:underline">Open {sectionTitle(section)}</Link>}
                </div>
                {task.due && <p className={cn('text-sm', late ? 'font-bold text-red-700' : 'text-nova-text-dim')}>{late ? 'Late, was due ' : 'Due '}{eventWhen(task.due)}</p>}
                {task.canWork ? (
                  <select
                    aria-label={`Status of ${task.title}`}
                    value={task.status}
                    disabled={busy}
                    onChange={(e) => {
                      const next = e.target.value as Status
                      if (next === 'stuck') { setError(''); setStuck(task) } else run(() => setTaskStatus(task.id, task.version, next))
                    }}
                    className={cn('min-h-[44px] cursor-pointer rounded-md border-2 px-3 text-sm font-semibold', STATUS_STYLE[task.status])}
                  >
                    {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                ) : (
                  <span className={cn('rounded-md border px-3 py-1.5 text-sm font-semibold', STATUS_STYLE[task.status])}>{STATUSES[task.status]}</span>
                )}
                {task.canManage && <Button variant="ghost" size="sm" className="min-h-[44px]" icon={<Pencil size={14} />} aria-label={`Edit ${task.title}`} onClick={() => open(toForm(task))} />}
              </li>
            )
          })}
        </ul>
      )}
      {choices.departments.length > 0 && (
        <Button variant="outline" size="sm" className="mt-3" icon={<Plus size={14} />}
          onClick={() => open({ title: '', details: '', department: choices.departments[0], event_id: eventId ?? '', owner_id: '', due: '' })}>{addLabel}</Button>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit task' : 'New task'}>
        {form && (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => saveTask(form), () => setForm(null)) }}>
            {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <Input label="Task" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} required autoFocus />
            <Select label="Team" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}
              options={withCurrent(choices.departments, form.department as Department).map((d) => ({ value: d, label: DEPARTMENTS[d] }))} />
            <Select label="Who does it" value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })}
              options={[{ value: '', label: 'Nobody yet' }, ...choices.crew.map((c) => ({ value: c.id, label: `${c.name}, ${DEPARTMENTS[c.department]}` }))]} />
            {!eventId && <Select label="Event" value={form.event_id} onChange={(e) => setForm({ ...form, event_id: e.target.value })}
              options={[{ value: '', label: 'Not about one event' }, ...choices.events.map((e) => ({ value: e.id, label: e.title }))]} />}
            <Input label="Due" type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
            <Textarea label="Notes" value={form.details} maxLength={2000} onChange={(e) => setForm({ ...form, details: e.target.value })} />
            <div className="flex gap-3">
              {form.id && <Button variant="danger" disabled={busy} onClick={() => { if (window.confirm(`Delete "${form.title}"? You can bring it back from the trash.`)) run(() => deleteTask(form.id!, form.version!), () => setForm(null)) }}>Delete</Button>}
              <Button type="submit" fullWidth loading={busy}>Save</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!stuck} onClose={() => setStuck(null)} size="sm" title="What is it waiting for?">
        {stuck && (
          <form className="flex flex-col gap-4" onSubmit={(e) => {
            e.preventDefault()
            const reason = String(new FormData(e.currentTarget).get('reason') ?? '')
            run(() => setTaskStatus(stuck.id, stuck.version, 'stuck', reason), () => setStuck(null))
          }}>
            {error && <p role="alert" className="rounded-md bg-red-100 p-3 text-sm text-red-800">{error}</p>}
            <Textarea label={stuck.title} name="reason" maxLength={300} required autoFocus hint="Everyone sees this on the overview." />
            <Button type="submit" fullWidth loading={busy}>Mark as stuck</Button>
          </form>
        )}
      </Modal>
    </div>
  )
}

const withCurrent = (departments: Department[], current: Department) => (departments.includes(current) ? departments : [current, ...departments])
