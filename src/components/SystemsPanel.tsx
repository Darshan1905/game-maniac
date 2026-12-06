import { MonitorSmartphone } from 'lucide-react'
import { formatCountdown, type StationStatus } from '../lib/time'

function remainingLabel(station: StationStatus): string {
  if (station.state === 'free') return 'Free'
  if (station.state === 'paused') {
    if (station.remainingMs == null) return 'Paused'
    return `Paused ${formatCountdown(station.remainingMs)}`
  }
  if (station.state === 'overdue') return 'Time up'
  if (station.remainingMs == null) return 'Open'
  return formatCountdown(station.remainingMs)
}

function rowTone(station: StationStatus): string {
  if (station.state === 'free') return 'border-emerald-200 bg-emerald-50'
  if (station.state === 'paused') return 'border-violet-300 bg-violet-50'
  if (station.state === 'overdue') return 'border-red-300 bg-red-50'
  if (station.state === 'ending') return 'border-orange-300 bg-orange-50'
  return 'border-amber-200 bg-amber-50'
}

function timeTone(station: StationStatus): string {
  if (station.state === 'free') return 'text-emerald-800'
  if (station.state === 'paused') return 'text-violet-800'
  if (station.state === 'overdue') return 'text-red-800'
  if (station.state === 'ending') return 'text-orange-900'
  return 'text-amber-900'
}

export function SystemsPanel({
  stations,
  isToday,
}: {
  stations: StationStatus[]
  isToday: boolean
}) {
  if (!isToday) {
    return (
      <div className="surface px-4 py-8 text-center text-sm text-[var(--muted)]">
        Switch to <strong>Today</strong> to see live system times.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-[var(--line)] bg-white px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
          <MonitorSmartphone size={16} />
          Systems
        </div>
        <p className="mt-1 text-sm text-[var(--muted)]">Name and time left only</p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {stations.map((station) => (
          <div
            key={station.console}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${rowTone(station)}`}
          >
            <div className="min-w-0 text-base font-semibold leading-snug text-[var(--ink)] break-words">
              {station.console}
            </div>
            <div className={`money shrink-0 text-lg font-bold tabular-nums ${timeTone(station)}`}>
              {remainingLabel(station)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
