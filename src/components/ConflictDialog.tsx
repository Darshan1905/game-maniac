import { AlertTriangle, X } from 'lucide-react'
import type { TimeBlock } from '../lib/conflicts'
import { formatTime12 } from '../lib/time'

export function ConflictDialog({
  conflicts,
  onCancel,
  onOverride,
}: {
  conflicts: TimeBlock[]
  onCancel: () => void
  onOverride: () => void
}) {
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-start gap-2">
            <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Time conflict</h2>
              <p className="text-sm text-[var(--muted)]">
                This system is already assigned for overlapping time
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-ghost p-2" onClick={onCancel} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-2 px-4 py-4">
          {conflicts.map((c) => (
            <div key={`${c.kind}-${c.id}`} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
              <div className="font-semibold text-amber-950">
                {c.console} · {c.name}
              </div>
              <div className="mt-1 text-amber-900/80">
                {c.kind === 'booking' ? 'Booking' : 'Session'} · {formatTime12(c.startTime)} –{' '}
                {formatTime12(c.endTime)}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 border-t border-[var(--line)] p-4">
          <button type="button" className="btn btn-ghost flex-1" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary flex-1" onClick={onOverride}>
            Override & assign
          </button>
        </div>
      </div>
    </div>
  )
}
