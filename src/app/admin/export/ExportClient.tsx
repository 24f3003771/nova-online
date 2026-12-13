'use client'

import { useState, useTransition } from 'react'
import { Download, FileText, Users, Mail, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { createClient } from '@/lib/neon/client'

function toCSV(rows: any[], headers: string[]): string {
  const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header = headers.join(',')
  const body = rows.map(row => headers.map(h => escape(row[h])).join(',')).join('\n')
  return `${header}\n${body}`
}

function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const exportTypes = [
  {
    id: 'users',
    label: 'Users',
    desc: 'All registered participants and their details',
    icon: Users,
    color: 'text-nova-primary',
    bg: 'bg-nova-primary/10',
    border: 'border-nova-primary/30',
    headers: ['full_name', 'email', 'phone', 'batch', 'city', 'state', 'zone', 'pincode', 'created_at'],
  },
  {
    id: 'registrations',
    label: 'Registrations',
    desc: 'Event registrations with participant and team info',
    icon: FileText,
    color: 'text-nova-accent',
    bg: 'bg-nova-accent/10',
    border: 'border-nova-accent/30',
    headers: ['user_name', 'user_email', 'phone', 'batch', 'city', 'state', 'zone', 'pincode', 'event_title', 'participation_type', 'team_name', 'team_code', 'registered_at'],
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    desc: 'Every point: zone, event, rank and who won it',
    icon: Trophy,
    color: 'text-nova-primary',
    bg: 'bg-nova-primary/10',
    border: 'border-nova-primary/30',
    headers: ['zone', 'zone_total', 'event', 'rank', 'points', 'winner', 'type', 'batch'],
  },
  {
    id: 'allowed_users',
    label: 'Allowed User List',
    desc: 'List of all pre-approved emails allowed to register',
    icon: Mail,
    color: 'text-nova-warning',
    bg: 'bg-nova-warning/10',
    border: 'border-nova-warning/30',
    headers: ['email', 'added_by_name', 'created_at'],
  },
]

export function ExportClient() {
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const handleExport = async (exportType: typeof exportTypes[0]) => {
    setLoadingId(exportType.id)
    try {
      const res = await fetch(`/api/admin/export?type=${exportType.id}`)
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to export data')
      }
      
      const { data } = await res.json()
      
      if (!data || data.length === 0) {
        alert('No data available to export.')
        setLoadingId(null)
        return
      }

      const csv = toCSV(data, exportType.headers)
      downloadCSV(csv, `nova-online-${exportType.id}-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch (err: any) {
      alert(`Export Error: ${err.message}`)
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-nova-text mb-1">Export</h1>
        <p className="text-nova-text-dim text-sm">Download data as CSV files for reporting</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-5 max-w-3xl">
        {exportTypes.map(exp => {
          const Icon = exp.icon
          return (
            <div key={exp.id} className={`glass rounded-md p-6 border ${exp.border} transition-all`}>
              <div className={`w-12 h-12 rounded-md ${exp.bg} border ${exp.border} flex items-center justify-center mb-4`}>
                <Icon size={22} className={exp.color} />
              </div>
              <h3 className="font-bold text-lg text-nova-text mb-1">{exp.label}</h3>
              <p className="text-nova-text-dim text-sm mb-5">{exp.desc}</p>
              <Button
                variant="outline"
                size="md"
                icon={<Download size={15} />}
                loading={loadingId === exp.id}
                onClick={() => handleExport(exp)}
              >
                Download CSV
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
