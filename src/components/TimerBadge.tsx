import { Clock3 } from 'lucide-react'
import type { LiveTimerInfo } from '../lib/time'

export function TimerBadge({ timer }: { timer: LiveTimerInfo }) {
  const tone =
    timer.runState === 'running'
      ? 'border-orange-300 bg-orange-100 text-orange-900'
      : timer.runState === 'paused'
        ? 'border-violet-300 bg-violet-100 text-violet-900'
        : timer.runState === 'completed'
          ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
          : 'border-sky-300 bg-sky-100 text-sky-900'

  const showPlayedBeside =
    timer.runState === 'running' && timer.label !== 'Played' && timer.playedMs > 0

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 shadow-sm ${tone}`}
      >
        <Clock3 size={16} className="shrink-0" />
        <div className="leading-tight">
          <div className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
            {timer.label}
          </div>
          <div className="money text-sm font-bold tabular-nums">{timer.value}</div>
          {timer.runState === 'completed' && timer.playedHours > 0 && (
            <div className="text-[10px] font-medium opacity-80">{timer.playedHours} hrs</div>
          )}
          {timer.runState === 'running' && timer.label === 'Played' && (
            <div className="text-[10px] font-medium opacity-80">{timer.playedHours} hrs</div>
          )}
        </div>
      </div>

      {showPlayedBeside && (
        <div className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white/80 px-2.5 py-1.5 text-orange-900 shadow-sm">
          <div className="leading-tight">
            <div className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
              Played
            </div>
            <div className="money text-sm font-bold tabular-nums">{timer.playedLabel}</div>
            <div className="text-[10px] font-medium opacity-80">{timer.playedHours} hrs</div>
          </div>
        </div>
      )}
    </div>
  )
}
