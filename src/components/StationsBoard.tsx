import { Clock3, Gamepad2, MonitorSmartphone, Square } from 'lucide-react'
import type { StationStatus } from '../lib/time'
import { formatClock, formatCountdown, formatPlayed, formatTime12 } from '../lib/time'
import type { Session } from '../types'

const stateStyles: Record<
  StationStatus['state'],
  { badge: string; card: string; label: string; timer: string }
> = {
  free: {
    badge: 'bg-emerald-100 text-emerald-800',
    card: 'border-emerald-200 bg-emerald-50/60',
    label: 'Free',
    timer: 'text-emerald-700',
  },
  occupied: {
    badge: 'bg-amber-100 text-amber-900',
    card: 'border-amber-200 bg-amber-50/70',
    label: 'Occupied',
    timer: 'text-amber-900',
  },
  ending: {
    badge: 'bg-orange-100 text-orange-900',
    card: 'border-orange-300 bg-orange-50',
    label: 'Ending soon',
    timer: 'text-orange-800',
  },
  paused: {
    badge: 'bg-violet-100 text-violet-900',
    card: 'border-violet-300 bg-violet-50',
    label: 'Paused',
    timer: 'text-violet-800',
  },
  overdue: {
    badge: 'bg-red-100 text-red-800',
    card: 'border-red-300 bg-red-50',
    label: 'Time up',
    timer: 'text-red-700',
  },
}

export function StationsBoard({
  stations,
  now,
  isToday,
  onEndSession,
}: {
  stations: StationStatus[]
  now: Date
  isToday: boolean
  onEndSession?: (session: Session) => void
}) {
  const free = stations.filter((s) => s.state === 'free').length
  const busy = stations.length - free

  return (
    <section className="surface rise overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <MonitorSmartphone size={18} />
            Stations
          </h2>
          <p className="text-sm text-[var(--muted)]">
            {isToday
              ? `${free} free · ${busy} occupied`
              : 'Live free/busy only for today — switch to Today'}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg)] px-3 py-2 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            Live clock
          </div>
          <div className="money text-lg font-bold text-[var(--ink)]">{formatClock(now)}</div>
        </div>
      </div>

      {!isToday ? (
        <p className="px-4 py-6 text-sm text-[var(--muted)]">
          Open <strong>Today</strong> to see which systems are free and time left on each station.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => {
            const style = stateStyles[station.state]
            const busy = station.state !== 'free' && station.session
            return (
              <article
                key={station.console}
                className={`rounded-xl border px-3 py-3 ${style.card}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Gamepad2 size={16} className="shrink-0 opacity-70" />
                      <h3 className="truncate font-semibold">{station.console}</h3>
                    </div>
                    <span className={`chip mt-2 ${style.badge}`}>{style.label}</span>
                  </div>

                  <div className={`text-right ${style.timer}`}>
                    {station.state === 'free' ? (
                      <div className="money text-xl font-bold">FREE</div>
                    ) : (
                      <>
                        <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                          Played
                        </div>
                        <div className="money text-xl font-bold">
                          {formatPlayed(station.elapsedMs || 0).label}
                        </div>
                        <div className="text-xs opacity-80">
                          {formatPlayed(station.elapsedMs || 0).hours} hrs
                          {station.remainingMs != null
                            ? ` · ${formatCountdown(station.remainingMs)} left`
                            : ''}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {station.session && (
                  <div className="mt-3 border-t border-black/5 pt-2 text-sm">
                    <div className="font-medium text-[var(--ink)]">{station.session.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 size={13} />
                        {formatTime12(station.session.startTime)}
                        {' – '}
                        {station.session.endTime ? formatTime12(station.session.endTime) : '…'}
                      </span>
                      {station.session.game ? <span>{station.session.game}</span> : null}
                    </div>
                  </div>
                )}

                {busy && onEndSession && station.session && (
                  <button
                    type="button"
                    className="btn mt-3 w-full border border-orange-400 bg-orange-500 px-3 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                    onClick={() => onEndSession(station.session!)}
                  >
                    <Square size={14} /> End session · free system
                  </button>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
