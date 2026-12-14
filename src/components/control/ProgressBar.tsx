import type { Progress } from '@/lib/control/data'

export function ProgressBar({ progress: { done, doing, total }, label }: { progress: Progress; label: string }) {
  return (
    <div>
      <div className="h-2.5 overflow-hidden rounded-full bg-nova-ink/10" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div className="h-full rounded-full bg-nova-success" style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
      </div>
      <p className="mt-1 text-sm text-nova-text-dim">
        {total === 0 ? 'No tasks yet' : `${done} of ${total} completed`}
        {doing > 0 && `, ${doing} ongoing`}
      </p>
    </div>
  )
}
