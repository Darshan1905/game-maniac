import { AlarmClock, Gamepad2 } from 'lucide-react'
import {
  formatCountdown,
  formatTime12,
  getLiveTimer,
  remainingMsForSession,
} from '../lib/time'
import type { Session } from '../types'
import { TimerBadge } from './TimerBadge'

export function EndingSoonPanel({
  sessions,
  now,
  isToday,
}: {
  sessions: Session[]
  now: Date
  isToday: boolean
}) {
  if (!isToday) {
    return (
      <div className="surface px-4 py-8 text-center text-sm text-[var(--muted)]">
        Switch to <strong>Today</strong> to see systems with 5 minutes or less left.
      </div>
    )
  }

  const ending = sessions
    .map((session) => {
      const left = remainingMsForSession(session, now)
      return { session, left }
    })
    .filter(
      (row): row is { session: Session; left: number } =>
        row.left != null && row.left > 0 && row.left <= 5 * 60 * 1000,
    )
    .sort((a, b) => a.left - b.left)

  if (ending.length === 0) {
    return (
      <div className="surface rise px-4 py-10 text-center">
        <AlarmClock className="mx-auto text-orange-500" size={28} />
        <p className="mt-3 text-lg font-semibold">No systems under 5 minutes</p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          When a session has 5 minutes or less left, it will appear here with alerts.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-orange-300 bg-orange-50 px-4 py-3">
        <div className="flex items-center gap-2 font-semibold text-orange-950">
          <AlarmClock size={18} />
          {ending.length} system{ending.length === 1 ? '' : 's'} ending soon
        </div>
        <p className="mt-1 text-sm text-orange-900/80">
          Beep + notification fires at 5 min left and when time ends.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ending.map(({ session, left }) => {
        const timer = getLiveTimer(session, now)
        return (
          <article
            key={session.id}
            className="rise rounded-2xl border border-orange-300 bg-orange-50 p-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{session.name}</h3>
                  <span className="chip bg-orange-200 text-orange-950">≤ 5 min</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-orange-950/80">
                  <span className="inline-flex items-center gap-1">
                    <Gamepad2 size={14} />
                    {session.console}
                  </span>
                  <span>
                    {formatTime12(session.startTime)} – {formatTime12(session.endTime)}
                  </span>
                </div>
              </div>
              <div className="text-right">
                {timer && <TimerBadge timer={timer} />}
                <div className="money mt-2 text-sm font-bold text-orange-900">
                  {formatCountdown(left)} left
                </div>
              </div>
            </div>
          </article>
        )
      })}
      </div>
    </div>
  )
}
