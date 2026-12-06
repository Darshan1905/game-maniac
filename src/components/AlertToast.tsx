import { BellRing, X } from 'lucide-react'
import type { AlertEvent } from '../lib/alerts'

export function AlertToast({
  toast,
  onClose,
}: {
  toast: AlertEvent
  onClose: () => void
}) {
  const tone =
    toast.kind === 'warning'
      ? 'border-orange-300 bg-orange-50 text-orange-950'
      : 'border-emerald-300 bg-emerald-50 text-emerald-950'

  return (
    <div
      className={`fixed left-1/2 top-3 z-[70] w-[min(420px,calc(100vw-1.5rem))] -translate-x-1/2 rounded-2xl border px-3 py-3 shadow-lg ${tone}`}
      role="alert"
    >
      <div className="flex items-start gap-2">
        <BellRing size={18} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{toast.title}</div>
          <p className="mt-0.5 text-sm opacity-90">{toast.body}</p>
        </div>
        <button type="button" className="btn btn-ghost p-1.5" onClick={onClose} aria-label="Dismiss">
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
