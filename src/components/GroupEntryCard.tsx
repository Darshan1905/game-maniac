import { useMemo } from 'react'
import { Gamepad2, Pause, Pencil, Play, Square, Trash2, Users } from 'lucide-react'
import {
  compareSortKeys,
  formatTime12,
  getGroupRunState,
  getLiveTimer,
  sortKeyForSession,
} from '../lib/time'
import type { GroupBundle, Session } from '../types'
import { saleLinesTotal } from '../types'
import { TimerBadge } from './TimerBadge'

const statusColor: Record<GroupBundle['status'], string> = {
  Paid: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Credit: 'bg-violet-100 text-violet-800',
}

function cardTone(runState: string, unpaidTimeUp: boolean) {
  if (unpaidTimeUp) return 'border-red-300 bg-red-50'
  if (runState === 'paused') return 'border-violet-300 bg-violet-50'
  if (runState === 'running') return 'border-orange-300 bg-orange-50'
  if (runState === 'completed') return 'border-emerald-300 bg-emerald-50'
  return 'border-[var(--line)] bg-white'
}

export function GroupEntryCard({
  group,
  now,
  onEdit,
  onDelete,
  onEndSession,
  onPauseSession,
  onResumeSession,
  onCollectPayment,
}: {
  group: GroupBundle
  now?: Date
  onEdit: () => void
  onDelete: () => void
  onEndSession?: (session: Session) => void
  onPauseSession?: (session: Session) => void
  onResumeSession?: (session: Session) => void
  onCollectPayment?: () => void
}) {
  const runState = now ? getGroupRunState(group.sessions, now) : 'unknown'
  const allReleased = group.sessions.every((s) => s.released)
  const allEnded =
    runState === 'completed' ||
    (!now && group.sessions.every((s) => Boolean(s.endTime)))
  const unpaidTimeUp =
    (group.status === 'Pending' || group.status === 'Credit') && allEnded && !allReleased
  const drinks = saleLinesTotal(group.drinkLines) || group.drinks || 0
  const food = saleLinesTotal(group.foodLines) || group.food || 0
  const showPaid =
    Boolean(onCollectPayment) &&
    (group.status === 'Pending' || group.status === 'Credit') &&
    (unpaidTimeUp || allReleased || runState === 'completed')

  const sortedSessions = useMemo(() => {
    if (!now) return group.sessions
    return [...group.sessions].sort((a, b) =>
      compareSortKeys(sortKeyForSession(a, now), sortKeyForSession(b, now)),
    )
  }, [group.sessions, now])

  return (
    <article
      className={`rise flex h-full flex-col rounded-2xl border p-3.5 ${cardTone(runState, unpaidTimeUp)}`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--ink)]">{group.name}</h3>
            <span className={`chip ${statusColor[group.status]}`}>{group.status}</span>
            <span className="chip bg-sky-100 text-sky-800">
              <Users size={12} /> {group.sessions.length} systems
            </span>
          </div>
          {group.friends ? (
            <p className="mt-1 text-sm text-[var(--muted)]">Friends: {group.friends}</p>
          ) : null}
          <p className="mt-1 text-sm text-[var(--muted)]">
            {[
              [
                group.sessions[0]?.alreadyPaid
                  ? `Already ₹${group.sessions[0].alreadyPaid}`
                  : null,
                group.paymentMode === 'Split' ||
                (group.sessions[0]?.cashPaid != null && group.sessions[0]?.upiPaid != null)
                  ? `Cash ₹${group.sessions[0]?.cashPaid || 0} · UPI ₹${group.sessions[0]?.upiPaid || 0}`
                  : group.sessions[0]?.cashPaid
                    ? `Cash ₹${group.sessions[0].cashPaid}`
                    : group.sessions[0]?.upiPaid
                      ? `UPI ₹${group.sessions[0].upiPaid}`
                      : group.paymentMode,
              ]
                .filter(Boolean)
                .join(' · '),
              drinks ? `Drinks ₹${drinks}` : null,
              group.chips ? `Chips ₹${group.chips}` : null,
              food ? `Food ₹${food}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-ghost p-2"
              onClick={onEdit}
              aria-label="Edit group"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="btn btn-danger p-2"
              onClick={onDelete}
              aria-label="Delete group"
            >
              <Trash2 size={15} />
            </button>
          </div>
          <div className="text-right">
            <div className="money text-lg font-bold text-[var(--ink)]">₹{group.total}</div>
            <div className="text-xs text-[var(--muted)]">Play ₹{group.playTotal}</div>
          </div>
        </div>
      </div>

      {showPaid && (
        <button
          type="button"
          className="btn mt-3 w-full border border-emerald-500 bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          onClick={onCollectPayment}
        >
          Paid · Cash / UPI split
        </button>
      )}

      <div className="mt-3 space-y-2 border-t border-black/5 pt-3">
        {sortedSessions.map((session) => {
          const timer = now ? getLiveTimer(session, now) : null
          const paused = timer?.runState === 'paused'
          const running = timer?.runState === 'running' || timer?.runState === 'upcoming'
          const timeUp =
            !session.released &&
            timer?.runState === 'completed' &&
            session.status !== 'Paid' &&
            session.status !== 'Credit'
          const showEnd = Boolean(onEndSession && (running || paused || timeUp))
          const showPause = Boolean(onPauseSession && running && !session.released)
          const showResume = Boolean(onResumeSession && paused && !session.released)
          const rowEnded = timer
            ? timer.runState === 'completed'
            : Boolean(session.endTime)
          const rowTone = paused
            ? 'border-violet-300 bg-violet-50'
            : running
              ? 'border-orange-200 bg-orange-100/70'
              : timeUp || (rowEnded && group.status === 'Pending' && !session.released)
                ? 'border-red-300 bg-red-50'
                : timer?.runState === 'completed'
                  ? 'border-emerald-200 bg-emerald-100/70'
                  : 'border-transparent bg-white/70'

          return (
            <div key={session.id} className={`rounded-xl border px-3 py-2 text-sm ${rowTone}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Gamepad2 size={14} />
                    <span className="break-words">{session.console}</span>
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {formatTime12(session.startTime)} –{' '}
                    {session.endTime ? formatTime12(session.endTime) : 'Open'}
                    {session.game ? ` · ${session.game}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {timer && <TimerBadge timer={timer} />}
                  <div className="money shrink-0 font-semibold">₹{session.price || 0}</div>
                </div>
              </div>
              {(showPause || showResume) && (
                <button
                  type="button"
                  className={`btn mt-2 w-full px-2.5 py-2 text-xs font-semibold ${
                    showResume
                      ? 'border border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
                      : 'border border-violet-300 bg-violet-50 text-violet-950'
                  }`}
                  onClick={() => (showResume ? onResumeSession?.(session) : onPauseSession?.(session))}
                >
                  {showResume ? (
                    <>
                      <Play size={12} /> Resume timer
                    </>
                  ) : (
                    <>
                      <Pause size={12} /> Pause timer
                    </>
                  )}
                </button>
              )}
              {showEnd && (
                <button
                  type="button"
                  className={`btn mt-2 w-full px-2.5 py-2 text-xs font-semibold text-white ${
                    timeUp
                      ? 'border border-red-500 bg-red-600 hover:bg-red-700'
                      : 'border border-orange-400 bg-orange-500 hover:bg-orange-600'
                  }`}
                  onClick={() => onEndSession?.(session)}
                >
                  <Square size={12} /> End session · see hours & set amount
                </button>
              )}
            </div>
          )
        })}
      </div>
    </article>
  )
}
