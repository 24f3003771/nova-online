'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Pencil, Trash2, Eye, EyeOff, ImagePlus, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { createClient } from '@/lib/neon/client'
import { eventSpan, formatIST } from '@/lib/utils/dateUtils'
import { toZonedTime, format } from 'date-fns-tz'
import type { EventRow, CategoryRow } from '@/lib/neon/types'
import { MAX_RANKS, rankName, sum } from '@/lib/ranks'
import { WinnersForm } from './WinnersForm'

type EventFormData = {
  title: string
  description: string
  category_id: string
  participation_type: 'individual' | 'team'
  team_size_min: string
  team_size_max: string
  rulebook_url: string
  organizer_name: string
  organizer_contact: string
  group_join_link: string
  venue: string
  event_date: string
  end_date: string
  start_time: string
  end_time: string
  deadline: string
  is_active: boolean
  is_submission_based: boolean
  /** One box per winner rank, as typed. */
  points: string[]
}

const TZ = 'Asia/Kolkata'

const emptyForm: EventFormData = {
  title: '', description: '', category_id: '', participation_type: 'individual',
  team_size_min: '2', team_size_max: '5', rulebook_url: '', organizer_name: '',
  organizer_contact: '', group_join_link: '', venue: '',
  event_date: '', end_date: '', start_time: '', end_time: '', deadline: '', is_active: true,
  is_submission_based: false, points: ['', '', ''],
}

interface AdminEventsClientProps {
  events: (EventRow & { categories?: { id: string; title: string; status: string } | null })[]
  categories: CategoryRow[]
  creatorId: string
  canManage: boolean
  /** Event id → how many ranks have a winner */
  decided: Record<string, number>
}

export function AdminEventsClient({ events, categories, creatorId, canManage, decided }: AdminEventsClientProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null)
  const [form, setForm] = useState<EventFormData>(emptyForm)
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [bannerPreview, setBannerPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [winnersFor, setWinnersFor] = useState<EventRow | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<EventRow | null>(null)

  const set = (key: keyof EventFormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(f => ({ ...f, [key]: e.target.value }))

  const openCreate = () => {
    setEditingEvent(null)
    setForm({ ...emptyForm, category_id: categories[0]?.id || '' })
    setBannerFile(null)
    setBannerPreview(null)
    setError(null)
    setModalOpen(true)
  }

  const openEdit = (event: EventRow & { categories?: any }) => {
    setEditingEvent(event)
    setForm({
      title: event.title,
      description: event.description || '',
      category_id: event.category_id || '',
      participation_type: event.participation_type,
      team_size_min: event.team_size_min?.toString() || '2',
      team_size_max: event.team_size_max?.toString() || '5',
      rulebook_url: event.rulebook_url || '',
      organizer_name: event.organizer_name || '',
      organizer_contact: event.organizer_contact || '',
      group_join_link: event.group_join_link || '',
      venue: event.venue || '',
      event_date: event.event_date || '',
      end_date: event.end_date || '',
      start_time: event.start_time || '',
      end_time: event.end_time || '',
      deadline: event.deadline ? format(toZonedTime(new Date(event.deadline), TZ), "yyyy-MM-dd'T'HH:mm", { timeZone: TZ }) : '',
      is_active: event.is_active,
      is_submission_based: event.is_submission_based,
      points: event.rank_points.map(String),
    })
    setBannerFile(null)
    setBannerPreview(event.banner_url ? `/api/files/event-banners/${event.banner_url}` : null)
    setError(null)
    setModalOpen(true)
  }

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBannerFile(file)
    setBannerPreview(URL.createObjectURL(file))
  }

  const handleSave = () => {
    if (!form.title.trim()) { setError('Title is required'); return }
    const name = form.title.trim().toLowerCase()
    if (events.some(e => e.id !== editingEvent?.id && e.title.trim().toLowerCase() === name)) { setError('There is already an event with this name'); return }
    if (form.end_date && (!form.event_date || form.end_date <= form.event_date)) { setError('The last day must be after the first day'); return }
    if (!form.end_date && form.start_time && form.end_time && form.end_time.slice(0, 5) <= form.start_time.slice(0, 5)) { setError('The end time must be after the start time'); return }
    const points = form.points.map(Number)
    const wrong = points.findIndex(p => !Number.isInteger(p) || p < 1 || p > 10000)
    if (wrong >= 0) { setError(`Points for the ${rankName(wrong + 1).toLowerCase()} must be a whole number from 1 to 10000`); return }
    setError(null)
    startTransition(async () => {
      const db = createClient()
      let bannerUrl = editingEvent?.banner_url || null

      if (bannerFile) {
        const ext = bannerFile.name.split('.').pop()?.toLowerCase()
        const path = `${crypto.randomUUID()}.${ext}`
        const { error: uploadErr } = await db.storage.from('event-banners').upload(path, bannerFile)
        if (uploadErr) { setError(`Banner upload failed: ${uploadErr.message}`); return }
        bannerUrl = path
      }

      const payload = {
        title: form.title.trim(),
        description: form.description || null,
        banner_url: bannerUrl,
        category_id: form.category_id || null,
        participation_type: form.participation_type,
        team_size_min: form.participation_type === 'team' ? parseInt(form.team_size_min) : null,
        team_size_max: form.participation_type === 'team' ? parseInt(form.team_size_max) : null,
        rulebook_url: form.rulebook_url || null,
        organizer_name: form.organizer_name || null,
        organizer_contact: form.organizer_contact || null,
        group_join_link: form.group_join_link || null,
        venue: form.venue || null,
        event_date: form.event_date || null,
        end_date: form.end_date || null,
        start_time: form.start_time || null,
        end_time: form.end_time || null,
        deadline: form.deadline ? new Date(form.deadline + '+05:30').toISOString() : null,
        is_active: form.is_active,
        is_submission_based: form.is_submission_based,
        rank_points: points,
        created_by: creatorId,
      }

      if (editingEvent) {
        const { error: saveErr } = await db.from('events').update(payload).eq('id', editingEvent.id)
        if (saveErr) { setError(`Failed to update: ${saveErr.message}`); return }
      } else {
        const { error: saveErr } = await db.from('events').insert(payload)
        if (saveErr) { setError(`Failed to create: ${saveErr.message}`); return }
      }

      setModalOpen(false)
      router.refresh()
    })
  }

  const handleDelete = (event: EventRow) => {
    startTransition(async () => {
      const db = createClient()
      const { error } = await db.from('events').delete().eq('id', event.id)
      if (error) { alert(`Delete failed: ${error.message}`); return }
      setDeleteConfirm(null)
      router.refresh()
    })
  }

  const handleToggleActive = (event: EventRow) => {
    startTransition(async () => {
      const db = createClient()
      const { error } = await db.from('events').update({ is_active: !event.is_active }).eq('id', event.id)
      if (error) { alert(`Update failed: ${error.message}`); return }
      router.refresh()
    })
  }

  const categoryOptions = categories.map(c => ({ value: c.id, label: c.title }))

  return (
    <div className="p-6 lg:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-4xl text-nova-text mb-1">Events</h1>
          <p className="text-nova-text-dim text-sm">{events.length} events total</p>
        </div>
        {canManage && <Button variant="primary" icon={<Plus size={18} />} onClick={openCreate}>New event</Button>}
      </div>

      {events.length === 0 ? (
        <div className="slab p-8 text-center sm:p-12">
          <h2 className="font-display text-3xl text-nova-primary">A clean answer sheet</h2>
          <p className="mx-auto mb-6 mt-2 max-w-[44ch] leading-relaxed">There are no events. Add a category first, then your first event, and students will see it at once.</p>
          {canManage && <Button icon={<Plus size={16} />} onClick={openCreate}>New event</Button>}
        </div>
      ) : (
        <ul className="slab divide-y divide-nova-ink/10">
          {events.map(event => (
            <li key={event.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
              <div className="min-w-[200px] flex-1">
                <h3 className="text-lg font-bold leading-snug">
                  {event.title}
                  {!event.is_active && <span className="badge-pending ml-3 align-middle">Hidden from students</span>}
                </h3>
                <p className="mt-0.5 text-sm text-nova-text-dim">
                  {[event.categories?.title, event.participation_type === 'team' ? 'Team' : 'Individual', eventSpan(event), event.venue].filter(Boolean).join(', ')}
                </p>
                <p className="text-sm text-nova-text-dim">
                  {event.rank_points.length === 0 ? 'No leaderboard points' : `${sum(event.rank_points)} points across ${event.rank_points.length} ${event.rank_points.length === 1 ? 'rank' : 'ranks'}, ${decided[event.id] ? `${decided[event.id]} decided` : 'winners not decided'}`}
                </p>
                {event.deadline && <p className="text-sm text-nova-warning">Registration closes {formatIST(event.deadline, 'd MMM, h:mm a')}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {canManage && event.rank_points.length > 0 && <Button variant="accent" size="sm" icon={<Trophy size={14} />} aria-label={`Winners of ${event.title}`} onClick={() => setWinnersFor(event)}>Winners</Button>}
                {canManage && <>
                <Button variant="outline" size="sm" icon={<Pencil size={14} />} onClick={() => openEdit(event)}>Edit</Button>
                <Button variant="ghost" size="sm" icon={event.is_active ? <EyeOff size={14} /> : <Eye size={14} />} loading={isPending} onClick={() => handleToggleActive(event)}>
                  {event.is_active ? 'Hide' : 'Show'}
                </Button>
                <Button variant="danger" size="sm" icon={<Trash2 size={14} />} aria-label={`Delete ${event.title}`} onClick={() => setDeleteConfirm(event)} />
                </>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="xl" title={editingEvent ? 'Edit event' : 'New event'}>
        <div className="flex flex-col gap-5 max-h-[65vh] overflow-y-auto pr-1">
          {error && <div className="p-3 rounded-lg bg-red-100 border border-red-200 text-red-700 text-sm">{error}</div>}

          {/* Banner */}
          <div>
            <label className="text-sm font-medium text-nova-text-dim block mb-2">Event banner</label>
            <label className={`flex items-center justify-center h-32 rounded-md border-2 border-dashed cursor-pointer transition-all ${bannerPreview ? 'border-nova-success/50 p-0 overflow-hidden' : 'border-nova-primary/30 hover:border-nova-primary'}`}>
              <input type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
              {bannerPreview
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={bannerPreview} alt="Banner" className="w-full h-full object-cover" />
                : <div className="text-center text-nova-muted text-sm"><ImagePlus size={24} className="mx-auto mb-1" aria-hidden="true" /><p>Choose a banner image</p></div>
              }
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Event title" value={form.title} onChange={set('title')} required autoFocus className="sm:col-span-2" />
            <Select label="Category" value={form.category_id} onChange={set('category_id')} options={categoryOptions} />
            <Select label="Who takes part" value={form.participation_type} onChange={set('participation_type')}
              options={[{ value: 'individual', label: 'Individual' }, { value: 'team', label: 'Team' }]} />

            {form.participation_type === 'team' && (
              <>
                <Input label="Smallest team" type="number" value={form.team_size_min} onChange={set('team_size_min')} min="2" max="15" />
                <Input label="Largest team" type="number" value={form.team_size_max} onChange={set('team_size_max')} min="2" max="15" />
              </>
            )}

            <Input label="Venue" value={form.venue} onChange={set('venue')} className="sm:col-span-2" />

            <Input label="Date" type="date" value={form.event_date} onChange={set('event_date')} />
            <Input label="Last day (only if it runs longer than one)" type="date" value={form.end_date} min={form.event_date} onChange={set('end_date')} />
            <Input label="Start time" type="time" value={form.start_time} onChange={set('start_time')} />
            <Input label="End time" type="time" value={form.end_time} onChange={set('end_time')} />
            <Input label="Registration closes" type="datetime-local" value={form.deadline} onChange={set('deadline')} className="sm:col-span-2" />

            <Input label="Organiser" value={form.organizer_name} onChange={set('organizer_name')} />
            <Input label="Organiser contact" placeholder="phone or email" value={form.organizer_contact} onChange={set('organizer_contact')} />
            <Input label="Group chat link" value={form.group_join_link} onChange={set('group_join_link')} className="sm:col-span-2" />
            <Input label="Rulebook link" placeholder="https://..." value={form.rulebook_url} onChange={set('rulebook_url')} className="sm:col-span-2" />
          </div>

          <fieldset className="rounded-md bg-nova-bg p-5">
            <legend className="sr-only">Leaderboard points</legend>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="w-full sm:w-64">
                <Select label="Winner ranks" value={String(form.points.length)}
                  onChange={e => setForm(f => ({ ...f, points: Array.from({ length: Number(e.target.value) }, (_, i) => f.points[i] ?? '') }))}
                  options={Array.from({ length: MAX_RANKS + 1 }, (_, n) => ({ value: String(n), label: n === 0 ? 'None, no points' : n === 1 ? '1, winner only' : `${n} ranks` }))} />
              </div>
              {form.points.length > 0 && <p className="text-lg" aria-live="polite">Event total <strong className="text-nova-primary">{sum(form.points.map(p => Number(p) || 0))} points</strong></p>}
            </div>
            {form.points.length > 0 && (
              <>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {form.points.map((value, i) => (
                    <Input key={i} id={`points-${i + 1}`} label={rankName(i + 1)} type="number" inputMode="numeric" min="1" max="10000" placeholder="Points" value={value}
                      onChange={e => setForm(f => ({ ...f, points: f.points.map((old, j) => (j === i ? e.target.value : old)) }))} />
                  ))}
                </div>
                <p className="mt-3 text-sm text-nova-text-dim">These points go to the winner&apos;s zone. If you change them later, the leaderboard updates by itself.</p>
              </>
            )}
          </fieldset>

          <Textarea label="Description" value={form.description} onChange={set('description')} className="min-h-[120px]" />

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <input type="checkbox" id="is_active" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} className="w-4 h-4 accent-nova-primary" />
              <label htmlFor="is_active" className="text-sm text-nova-text-dim cursor-pointer">Visible to students</label>
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="is_submission_based" checked={form.is_submission_based} onChange={e => setForm(f => ({ ...f, is_submission_based: e.target.checked }))} className="w-4 h-4 accent-nova-primary" />
              <label htmlFor="is_submission_based" className="text-sm text-nova-text-dim cursor-pointer">Ask for a submission link when people register</label>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="ghost" fullWidth onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" fullWidth loading={isPending} onClick={handleSave}>
              {editingEvent ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!winnersFor} onClose={() => setWinnersFor(null)} size="lg" title={winnersFor ? `Winners of ${winnersFor.title}` : undefined}>
        {winnersFor && <WinnersForm key={winnersFor.id} event={winnersFor} onClose={() => setWinnersFor(null)} />}
      </Modal>

      {/* Delete Confirm */}
      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} size="sm" title="Delete event">
        {deleteConfirm && (
          <div className="flex flex-col gap-4">
            <p className="text-nova-text-dim text-sm">Are you sure you want to delete <strong className="text-nova-text">{deleteConfirm.title}</strong>? This will also remove all registrations{decided[deleteConfirm.id] ? ', and take its points off the leaderboard' : ''}.</p>
            <div className="flex gap-3">
              <Button variant="ghost" fullWidth onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button variant="danger" fullWidth loading={isPending} onClick={() => handleDelete(deleteConfirm)}>Delete</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
