import { cn } from './Button'
import type { PaymentStatus, ParticipationType } from '@/lib/neon/types'

interface BadgeProps {
  children: React.ReactNode
  className?: string
}

export function Badge({ children, className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold', className)}>
      {children}
    </span>
  )
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const map = {
    pending:  { cls: 'badge-pending',  dot: '●', label: 'Pending' },
    approved: { cls: 'badge-approved', label: 'Approved' },
    rejected: { cls: 'badge-rejected', label: 'Rejected' },
  }
  const { cls, label } = map[status]
  return <span className={cls}>{label}</span>
}

export function ParticipationBadge({ type }: { type: ParticipationType }) {
  return type === 'individual'
    ? <span className="badge-individual">Individual</span>
    : <span className="badge-team">Team</span>
}

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-nova-primary/10 text-nova-primary border border-nova-primary/20')}>
      {category}
    </span>
  )
}

export function RoleBadge({ level }: { level: number }) {
  const map: Record<number, { label: string; cls: string }> = {
    1: { label: 'Student',     cls: 'bg-gray-100 text-gray-900' },
    2: { label: 'Volunteer',   cls: 'bg-cyan-100 text-cyan-900' },
    3: { label: 'OC Team',     cls: 'bg-blue-100 text-blue-900' },
    4: { label: 'Admin',       cls: 'bg-purple-100 text-purple-900' },
    5: { label: 'Super Admin', cls: 'bg-pink-100 text-pink-900' },
  }
  const { label, cls } = map[level] ?? map[1]
  return <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold', cls)}>{label}</span>
}
