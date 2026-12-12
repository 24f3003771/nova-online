'use client'

import { useState, useTransition, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { PaymentBadge, RoleBadge } from '@/components/ui/Badge'
import { createClient } from '@/lib/neon/client'
import { formatIST } from '@/lib/utils/dateUtils'

export function AdminUsersClient({ users, roles, types, myLevel }: { users: any[]; roles: any[]; types: any[]; myLevel: number }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState('')
  const [filterBatch, setFilterBatch] = useState('all')
  const [filterZone, setFilterZone] = useState('all')
  const [filterRole, setFilterRole] = useState('all')

  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    return users.filter(u => {
      const matchSearch = search === '' ||
        u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase())
      const matchBatch = filterBatch === 'all' || u.batch === filterBatch
      const matchZone = filterZone === 'all' || u.zone === filterZone
      const matchRole = filterRole === 'all' || u.user_roles?.name === filterRole
      return matchSearch && matchBatch && matchZone && matchRole
    })
  }, [users, search, filterBatch, filterZone, filterRole])

  const updateUserRole = (userId: string, roleId: string) => {
    startTransition(async () => {
      const db = createClient()
      const { error } = await db.from('users').update({ role_id: roleId }).eq('id', userId)
      setError(error?.message || '')
      router.refresh()
    })
  }

  const updateUserType = (userId: string, typeId: string) => {
    startTransition(async () => {
      const db = createClient()
      const { error } = await db.from('users').update({ type_id: typeId }).eq('id', userId)
      setError(error?.message || '')
      router.refresh()
    })
  }

  const batchFilters = useMemo(() => ['all', ...Array.from(new Set(users.map(u => u.batch).filter(Boolean) as string[])).sort()], [users])
  const zoneFilters = useMemo(() => ['all', ...Array.from(new Set(users.map(u => u.zone).filter(Boolean) as string[])).sort()], [users])
  const roleFilters = ['all', ...roles.map(r => r.name)]

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-nova-text mb-1">Users</h1>
        <p className="text-nova-text-dim text-sm">{users.length} total, {filtered.length} shown</p>
      </div>

      {error && <p role="alert" className="mb-6 font-semibold text-red-700">{error}</p>}

      {/* Controls */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nova-muted" />
          <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="nova-input pl-9 text-sm" />
        </div>
        <div className="flex gap-3 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {batchFilters.map(f => (
              <button key={f} onClick={() => setFilterBatch(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${filterBatch === f ? 'bg-nova-primary text-white' : 'glass text-nova-text-dim hover:text-nova-text'}`}>{f}</button>
            ))}
          </div>
          <div className="flex gap-1.5 flex-wrap">
            <select
              value={filterZone}
              onChange={e => setFilterZone(e.target.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize outline-none cursor-pointer transition-all border ${filterZone === 'all' ? 'glass border-transparent text-nova-text-dim hover:text-nova-text' : 'bg-nova-primary/20 border-nova-primary/50 text-white'}`}
            >
              <option value="all" className="bg-nova-navy text-nova-text">All Zones</option>
              {zoneFilters.filter(f => f !== 'all').map(f => (
                <option key={f} value={f} className="bg-nova-navy text-nova-text capitalize">{f}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {roleFilters.map(f => (
              <button key={f} onClick={() => setFilterRole(f)} className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${filterRole === f ? 'bg-nova-primary text-white' : 'glass text-nova-text-dim hover:text-nova-text'}`}>{f.replace('_', ' ')}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="slab overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-nova-ink/10">
              <tr className="text-nova-muted text-xs font-semibold">
                <th className="text-left px-5 py-4">Name</th>
                <th className="text-left px-5 py-4 hidden lg:table-cell">Email</th>
                <th className="text-left px-5 py-4">Batch</th>
                <th className="text-left px-5 py-4">Zone</th>
                <th className="text-left px-5 py-4">Payment</th>
                <th className="text-left px-5 py-4">Role</th>
                {myLevel >= 5 && <th className="text-left px-5 py-4">Type</th>}
                <th className="text-left px-5 py-4 hidden xl:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-nova-ink/10">
              {filtered.map(u => (
                <tr key={u.id} className="hover:bg-nova-ink/5 transition-colors">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-nova-primary/30 flex items-center justify-center text-xs font-bold text-nova-primary font-display shrink-0">
                        {u.full_name?.[0]}
                      </div>
                      <span className="font-medium text-nova-text truncate max-w-[120px]">{u.full_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-nova-muted text-xs hidden lg:table-cell truncate max-w-[180px]">{u.email}</td>
                  <td className="px-5 py-3 text-nova-text text-xs">{u.batch || '—'}</td>
                  <td className="px-5 py-3 text-nova-text text-xs truncate max-w-[100px]">{u.zone || '—'}</td>
                  <td className="px-5 py-3"><PaymentBadge status={u.payment_status} /></td>
                  <td className="px-5 py-3">
                    {myLevel >= 5 ? (
                      <select
                        value={u.role_id || ''}
                        onChange={e => updateUserRole(u.id, e.target.value)}
                        disabled={isPending}
                        className="bg-nova-navy border border-nova-primary/30 text-nova-text text-xs rounded-lg px-2 py-1.5 outline-none focus:border-nova-primary cursor-pointer"
                      >
                        {roles.map(r => (
                          <option key={r.id} value={r.id}>{r.name} (L{r.permissions_level})</option>
                        ))}
                      </select>
                    ) : (
                      <RoleBadge level={u.user_roles?.permissions_level ?? 1} />
                    )}
                  </td>
                  {myLevel >= 5 && (
                    <td className="px-5 py-3">
                      <select
                        value={u.type_id || ''}
                        onChange={e => updateUserType(u.id, e.target.value)}
                        disabled={isPending}
                        className="bg-nova-navy border border-nova-primary/30 text-nova-text text-xs rounded-lg px-2 py-1.5 outline-none focus:border-nova-primary cursor-pointer"
                      >
                        {types.map(t => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </td>
                  )}
                  <td className="px-5 py-3 text-nova-muted text-xs hidden xl:table-cell">{formatIST(u.created_at, 'MMM d')}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="text-center py-12 text-nova-muted">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
