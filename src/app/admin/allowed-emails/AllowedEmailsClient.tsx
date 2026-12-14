'use client'

import { useState, useTransition } from 'react'
import { createClient } from '@/lib/neon/client'
import { useRouter } from 'next/navigation'
import { Trash2, Plus, Users, Mail, Edit2, Check, X, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { formatIST } from '@/lib/utils/dateUtils'
import { isIimbEmail } from '@/lib/utils/iimb'

const IIMB_ONLY = 'The email must end with @iimb.ac.in'

export default function AllowedEmailsClient({ initialEmails, listOnly }: { initialEmails: any[]; listOnly: boolean }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [emails, setEmails] = useState(initialEmails)
  const [singleEmail, setSingleEmail] = useState('')
  const [bulkEmails, setBulkEmails] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editEmail, setEditEmail] = useState('')

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  
  const [searchTerm, setSearchTerm] = useState('')

  const filteredEmails = emails.filter(item => 
    (item.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(filteredEmails.length / itemsPerPage)
  const paginatedEmails = filteredEmails.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const db = createClient()

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!singleEmail.trim()) return
    
    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const { data: userData } = await db.auth.getUser()
        if (!userData.user) throw new Error('Not authenticated')

        const targetEmail = singleEmail.trim().toLowerCase()
        if (!isIimbEmail(targetEmail)) throw new Error(IIMB_ONLY)

        const { data, error: insertError } = await db
          .from('allowed_emails')
          .insert({ email: targetEmail, added_by: userData.user.id })
          .select('id, email, created_at, users!added_by(full_name)')
          .single()

        if (insertError) {
          if (insertError.code === '23505') throw new Error('This email is already on the list')
          throw insertError
        }

        setEmails(prev => [data, ...prev])
        setSingleEmail('')
        setSuccess('Email added successfully!')
        router.refresh()
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!bulkEmails.trim()) return

    setError(null)
    setSuccess(null)
    
    startTransition(async () => {
      try {
        const { data: userData } = await db.auth.getUser()
        if (!userData.user) throw new Error('Not authenticated')

        // Takes anything with emails in it: one per line, commas, or a column copied from a sheet.
        const list = Array.from(new Set(bulkEmails.toLowerCase().match(/[^\s,;:"'<>()[\]{}]+@[^\s,;:"'<>()[\]{}]+/g) ?? []))
        if (list.length === 0) throw new Error('No emails found in that text')
        const wrong = list.filter(email => !isIimbEmail(email))
        if (wrong.length > 0) throw new Error(`Nothing was added. These do not end with @iimb.ac.in: ${wrong.slice(0, 5).join(', ')}${wrong.length > 5 ? ` and ${wrong.length - 5} more` : ''}`)

        const { data: already, error: readError } = await db.from('allowed_emails').select('email').in('email', list)
        if (readError) throw readError
        const known = new Set((already || []).map((row: any) => row.email))
        const fresh = list.filter(email => !known.has(email))
        if (fresh.length === 0) throw new Error('Everyone there is already on the list')

        const { data, error: insertError } = await db
          .from('allowed_emails')
          .insert(fresh.map(email => ({ email, added_by: userData.user.id })))
          .select('id, email, created_at, users!added_by(full_name)')

        if (insertError) throw insertError

        setEmails(prev => [...(data || []), ...prev].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()))
        setBulkEmails('')
        setSuccess(`Added ${fresh.length}.${known.size ? ` Skipped ${known.size} already on the list.` : ''}`)
        router.refresh()
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to remove this email?')) return

    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const { error: deleteError } = await db
          .from('allowed_emails')
          .delete()
          .eq('id', id)

        if (deleteError) throw deleteError

        setEmails(prev => prev.filter(e => e.id !== id))
        setSuccess('Email removed from the allowed list.')
        router.refresh()
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  const handleEditSave = async (id: string) => {
    if (!editEmail.trim()) return

    setError(null)
    setSuccess(null)
    startTransition(async () => {
      try {
        const targetEmail = editEmail.trim().toLowerCase()
        if (!isIimbEmail(targetEmail)) throw new Error(IIMB_ONLY)

        const { error: updateError } = await db
          .from('allowed_emails')
          .update({ email: targetEmail })
          .eq('id', id)

        if (updateError) {
          if (updateError.code === '23505') throw new Error('This email is already on the list')
          throw updateError
        }

        setEmails(prev => prev.map(e => e.id === id ? { ...e, email: targetEmail } : e))
        setEditingId(null)
        setSuccess('Email updated successfully!')
        router.refresh()
      } catch (err: any) {
        setError(err.message)
      }
    })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Forms column */}
      <div className="lg:col-span-1 space-y-6">
        {!listOnly && <p className="leading-relaxed">You do not need to add students. They join this list by themselves when they register. Remove someone to stop them from logging in.</p>}
        {listOnly && <>
        <div className="glass rounded-md p-6 border border-nova-ink/10">
          <h2 className="text-xl font-bold text-nova-text mb-4 flex items-center gap-2">
            <Mail size={18} className="text-nova-primary" /> Add one email
          </h2>
          <form onSubmit={handleAddSingle} className="space-y-4">
            <Input
              type="email"
              placeholder="student@iimb.ac.in"
              value={singleEmail}
              onChange={e => setSingleEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={isPending} fullWidth icon={<Plus size={16} />}>
              Add Email
            </Button>
          </form>
        </div>

        <div className="glass rounded-md p-6 border border-nova-ink/10">
          <h2 className="text-xl font-bold text-nova-text mb-4 flex items-center gap-2">
            <Users size={18} className="text-nova-accent" /> Add many emails
          </h2>
          <form onSubmit={handleBulkAdd} className="space-y-4">
            <textarea
              className="w-full h-32 rounded-md border border-nova-ink/10 bg-nova-ink/5 p-3 text-sm text-nova-text placeholder:text-nova-muted outline-none focus:border-nova-primary/50 transition-colors font-mono"
              aria-label="IIMB emails"
              placeholder={'Paste emails here, one on each line\n\na@iimb.ac.in\nb@iimb.ac.in'}
              value={bulkEmails}
              onChange={e => setBulkEmails(e.target.value)}
              required
            />
            <Button type="submit" variant="outline" loading={isPending} fullWidth icon={<Plus size={16} />}>
              Bulk Add
            </Button>
          </form>
        </div>

        </>}

        {error && (
          <div className="p-4 rounded-md bg-red-100 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="p-4 rounded-md bg-green-500/10 border border-green-500/20 text-green-700 text-sm">
            {success}
          </div>
        )}
      </div>

      {/* List column */}
      <div className="lg:col-span-2 slab overflow-hidden flex flex-col min-h-[500px]">
        <div className="p-6 border-b border-nova-ink/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-nova-text shrink-0">Allowed emails ({filteredEmails.length})</h2>
          <div className="w-full sm:w-64">
            <Input
              type="text"
              placeholder="Search emails..."
              value={searchTerm}
              onChange={e => {
                setSearchTerm(e.target.value)
                setCurrentPage(1)
              }}
              icon={<Search size={16} />}
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-4 space-y-2">
          {filteredEmails.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-nova-muted space-y-2">
              <Mail size={32} className="opacity-20" />
              <p>{searchTerm ? 'No matching emails found.' : 'No emails in the allowed list yet.'}</p>
            </div>
          ) : (
            paginatedEmails.map(item => (
              <div key={item.id} className="flex items-center justify-between p-4 rounded-md bg-nova-ink/5 border border-nova-ink/10 hover:bg-nova-ink/10 transition-colors">
                {editingId === item.id ? (
                  <div className="flex-1 flex flex-col md:flex-row gap-2 mr-4">
                    <Input 
                      value={editEmail} 
                      onChange={e => setEditEmail(e.target.value)} 
                      placeholder="IIMB Email"
                      className="h-10 text-sm bg-nova-ink/5"
                    />
                  </div>
                ) : (
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-nova-text truncate text-sm md:text-base">{item.email}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <p className="text-xs text-nova-muted truncate">
                        {(item.users as any)?.full_name ? `Added by: ${(item.users as any).full_name}` : 'Joined by registering'}
                      </p>
                      <span className="text-xs text-nova-muted/50">•</span>
                      <p className="text-xs text-nova-muted">
                        {formatIST(item.created_at, 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="flex gap-1 shrink-0 ml-4">
                  {editingId === item.id ? (
                    <>
                      <button
                        onClick={() => handleEditSave(item.id)}
                        disabled={isPending}
                        className="p-2 text-green-700 hover:bg-green-500/10 rounded-lg transition-colors disabled:opacity-50"
                        title="Save"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        disabled={isPending}
                        className="p-2 text-nova-muted hover:text-nova-text hover:bg-nova-ink/10 rounded-lg transition-colors disabled:opacity-50"
                        title="Cancel"
                      >
                        <X size={18} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingId(item.id)
                          setEditEmail(item.email || '')
                        }}
                        disabled={isPending}
                        className="p-2 text-nova-muted hover:text-nova-primary hover:bg-nova-primary/10 rounded-lg transition-colors disabled:opacity-50"
                        title="Edit"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={isPending}
                        className="p-2 text-nova-muted hover:text-red-700 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        title="Remove"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-nova-ink/10 flex items-center justify-between bg-nova-ink/5">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-nova-muted font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
