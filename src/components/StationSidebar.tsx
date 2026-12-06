import { Clock3, MonitorSmartphone, Pause, Play, Square, X } from 'lucide-react'
import type { StationStatus } from '../lib/time'
import { formatClock, formatCountdown, formatPlayed, formatTime12 } from '../lib/time'
import type { Session } from '../types'

function timerText(station: StationStatus): string {
  if (station.state === 'free') return 'Available'
  const played = formatPlayed(station.elapsedMs || 0).label
  if (station.state === 'paused') {
    if (station.remainingMs == null) return `Paused · Played ${played}`
    return `Paused · ${formatCountdown(station.remainingMs)} left`
  }
  if (station.state === 'overdue') return `Time up · Played ${played}`
  if (station.remainingMs == null) return `Played ${played}`
  return `Played ${played} · ${formatCountdown(station.remainingMs)} left`
}

function StationRow({
  station,
  onEndSession,
  onPauseSession,
  onResumeSession,
}: {
  station: StationStatus
  onEndSession?: (session: Session) => void
  onPauseSession?: (session: Session) => void
  onResumeSession?: (session: Session) => void
}) {
  const busy = station.state !== 'free'
  const overdue = station.state === 'overdue'
  const ending = station.state === 'ending'
  const paused = station.state === 'paused'
  const tone = !busy
    ? 'border-emerald-200 bg-emerald-50'
    : paused
      ? 'border-violet-300 bg-violet-50'
      : overdue
        ? 'border-red-300 bg-red-50'
        : ending
          ? 'border-orange-200 bg-orange-50'
          : 'border-amber-200 bg-amber-50'
  const timerTone = !busy
    ? 'text-emerald-700'
    : paused
      ? 'text-violet-800'
      : overdue
        ? 'text-red-800'
        : 'text-amber-900'

  return (
    <div className={`rounded-xl border px-3 py-2.5 ${tone}`}>
      <div className="text-sm font-semibold leading-snug text-[var(--ink)] break-words">
        {station.console}
      </div>
      {station.session ? (
        <div className="mt-0.5 text-xs leading-snug text-[var(--muted)] break-words">
          {station.session.name}
        </div>
      ) : (
        <div className="mt-0.5 text-xs font-medium text-emerald-700">Ready</div>
      )}
      <div className={`money mt-1.5 text-xs font-bold leading-snug ${timerTone}`}>
        {timerText(station)}
      </div>
      {station.session && (station.session.startTime || station.session.endTime) && (
        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--muted)]">
          <Clock3 size={11} className="shrink-0" />
          <span>
            {formatTime12(station.session.startTime)} –{' '}
            {station.session.endTime ? formatTime12(station.session.endTime) : '…'}
          </span>
        </div>
      )}
      {busy && station.session && (paused ? onResumeSession : onPauseSession) && !overdue && (
        <button
          type="button"
          className={`btn mt-2 w-full px-2 py-1.5 text-xs font-semibold ${
            paused
              ? 'border border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
              : 'border border-violet-300 bg-violet-50 text-violet-950'
          }`}
          onClick={() =>
            paused ? onResumeSession?.(station.session!) : onPauseSession?.(station.session!)
          }
        >
          {paused ? (
            <>
              <Play size={12} /> Resume
            </>
          ) : (
            <>
              <Pause size={12} /> Pause
            </>
          )}
        </button>
      )}
      {busy && station.session && onEndSession && (
        <button
          type="button"
          className={`btn mt-2 w-full px-2 py-1.5 text-xs font-semibold text-white ${
            overdue
              ? 'border border-red-500 bg-red-600 hover:bg-red-700'
              : 'border border-orange-400 bg-orange-500 hover:bg-orange-600'
          }`}
          onClick={() => onEndSession(station.session!)}
        >
          <Square size={12} /> {overdue ? 'End session · set amount' : 'End · free'}
        </button>
      )}
    </div>
  )
}

export function StationSidebar({
  stations,
  now,
  isToday,
  open,
  onClose,
  onEndSession,
  onPauseSession,
  onResumeSession,
}: {
  stations: StationStatus[]
  now: Date
  isToday: boolean
  open: boolean
  onClose: () => void
  onEndSession?: (session: Session) => void
  onPauseSession?: (session: Session) => void
  onResumeSession?: (session: Session) => void
}) {
  const free = stations.filter((s) => s.state === 'free')
  const occupied = stations.filter((s) => s.state !== 'free')

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/35 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={`station-sidebar fixed inset-y-0 left-0 z-50 flex h-svh w-[min(340px,92vw)] flex-col border-r border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_96%,#d7f0ec)] shadow-xl transition-transform duration-200 sm:w-[300px] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <MonitorSmartphone size={16} />
              Systems
            </div>
            <div className="money mt-1 text-lg font-bold text-[var(--ink)]">{formatClock(now)}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost p-2"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-2 border-b border-[var(--line)] px-4 py-3">
          <div className="flex-1 rounded-xl bg-emerald-100 px-3 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
              Free
            </div>
            <div className="money text-xl font-bold text-emerald-800">{free.length}</div>
          </div>
          <div className="flex-1 rounded-xl bg-amber-100 px-3 py-2 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-900">
              Busy
            </div>
            <div className="money text-xl font-bold text-amber-900">{occupied.length}</div>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {!isToday ? (
            <p className="px-1 text-sm text-[var(--muted)]">
              Switch to <strong>Today</strong> to see live free / occupied systems.
            </p>
          ) : (
            <>
              <section>
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Free systems
                </h3>
                {free.length === 0 ? (
                  <p className="px-1 text-sm text-[var(--muted)]">No free systems right now</p>
                ) : (
                  <div className="space-y-2">
                    {free.map((s) => (
                      <StationRow key={s.console} station={s} />
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-amber-900">
                  Occupied systems
                </h3>
                {occupied.length === 0 ? (
                  <p className="px-1 text-sm text-[var(--muted)]">All systems are free</p>
                ) : (
                  <div className="space-y-2">
                    {occupied.map((s) => (
                      <StationRow
                        key={s.console}
                        station={s}
                        onEndSession={onEndSession}
                        onPauseSession={onPauseSession}
                        onResumeSession={onResumeSession}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </aside>
    </>
  )
}
