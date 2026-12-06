import { Gamepad2, Pause, Pencil, Play, Square, Trash2, Users } from 'lucide-react'
import { formatTime12, getLiveTimer } from '../lib/time'
import type { Session } from '../types'
import { saleLinesTotal, sessionTotal, sessionTypeLabel } from '../types'
import { TimerBadge } from './TimerBadge'

const statusColor: Record<Session['status'], string> = {
  Paid: 'bg-emerald-100 text-emerald-800',
  Pending: 'bg-amber-100 text-amber-800',
  Credit: 'bg-violet-100 text-violet-800',
}

function cardTone(runState: string | undefined, status: Session['status'], released?: boolean) {
  if (!released && runState === 'completed' && status === 'Pending') {
    return 'border-red-300 bg-red-50'
  }
  if (runState === 'paused') return 'border-violet-300 bg-violet-50'
  if (runState === 'running') return 'border-orange-300 bg-orange-50'
  if (runState === 'completed') return 'border-emerald-300 bg-emerald-50'
  return 'border-[var(--line)] bg-white'
}

export function SessionCard({
  session,
  now,
  onEdit,
  onDelete,
  onEnd,
  onPause,
  onResume,
  onConvertToGroup,
  onCollectPayment,
}: {
  session: Session
  now?: Date
  onEdit: () => void
  onDelete: () => void
  onEnd?: () => void
  onPause?: () => void
  onResume?: () => void
  onConvertToGroup?: () => void
  onCollectPayment?: () => void
}) {
  const drinks = saleLinesTotal(session.drinkLines) || session.drinks || 0
  const food = saleLinesTotal(session.foodLines) || session.food || 0
  const total = sessionTotal({
    price: session.price,
    drinks,
    chips: session.chips,
    food,
  })
  const extras = [
    drinks ? `Drinks ₹${drinks}` : null,
    session.chips ? `Chips ₹${session.chips}` : null,
    food ? `Food ₹${food}` : null,
  ].filter(Boolean)
  const timer = now ? getLiveTimer(session, now) : null
  const paused = timer?.runState === 'paused'
  const running = timer?.runState === 'running' || timer?.runState === 'upcoming'
  const timeUp =
    !session.released &&
    timer?.runState === 'completed' &&
    session.status !== 'Paid' &&
    session.status !== 'Credit'
  const showEnd = Boolean(onEnd && (running || paused || timeUp))
  const showPause = Boolean(onPause && running && !session.released)
  const showResume = Boolean(onResume && paused && !session.released)
  const showPaid =
    Boolean(onCollectPayment) &&
    (session.status === 'Pending' || session.status === 'Credit') &&
    (timeUp || session.released || timer?.runState === 'completed')

  return (
    <article
      className={`rise flex h-full flex-col rounded-2xl border p-3.5 ${cardTone(
        timer?.runState,
        session.status,
        session.released,
      )}`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 pr-1">
            <h3 className="truncate text-base font-semibold text-[var(--ink)]">{session.name}</h3>
            <span className={`chip ${statusColor[session.status]}`}>{session.status}</span>
            {session.groupId ? (
              <span className="chip bg-sky-100 text-sky-800">
                <Users size={12} /> Group
              </span>
            ) : (
              <span className="chip bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                {sessionTypeLabel(session.type)}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              <Gamepad2 size={14} />
              {session.console}
            </span>
            {(session.startTime || session.endTime) && (
              <span>
                {formatTime12(session.startTime)} –{' '}
                {session.endTime ? formatTime12(session.endTime) : 'Open'}
              </span>
            )}
            <span>
              {[
                session.alreadyPaid
                  ? `Already ₹${session.alreadyPaid}`
                  : null,
                session.paymentMode === 'Split' ||
                (session.cashPaid != null && session.upiPaid != null)
                  ? `Cash ₹${session.cashPaid || 0} · UPI ₹${session.upiPaid || 0}`
                  : session.cashPaid
                    ? `Cash ₹${session.cashPaid}`
                    : session.upiPaid
                      ? `UPI ₹${session.upiPaid}`
                      : session.paymentMode,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
            {session.game ? <span>{session.game}</span> : null}
          </div>
          {session.friends ? (
            <p className="mt-1 text-xs text-[var(--muted)]">With: {session.friends}</p>
          ) : null}
          {extras.length > 0 && (
            <p className="mt-1 text-sm text-[var(--muted)]">{extras.join(' · ')}</p>
          )}
          {timer && (
            <div className="mt-2">
              <TimerBadge timer={timer} />
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-ghost p-2"
              onClick={onEdit}
              aria-label="Edit"
              title="Edit"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="btn btn-danger p-2"
              onClick={onDelete}
              aria-label="Delete"
              title="Delete"
            >
              <Trash2 size={15} />
            </button>
          </div>
          <div className="money text-lg font-bold text-[var(--ink)]">₹{total}</div>
        </div>
      </div>

      {!session.groupId && onConvertToGroup && (
        <button
          type="button"
          className="btn btn-ghost mt-3 w-full border border-sky-300 bg-sky-50 px-3 py-2.5 text-sm font-semibold text-sky-900"
          onClick={onConvertToGroup}
        >
          <Users size={14} /> Add system · move to Groups
        </button>
      )}

      {(showPause || showResume) && (
        <button
          type="button"
          className={`btn mt-2 w-full px-3 py-2.5 text-sm font-semibold ${
            showResume
              ? 'border border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
              : 'border border-violet-300 bg-violet-50 text-violet-950 hover:bg-violet-100'
          }`}
          onClick={showResume ? onResume : onPause}
        >
          {showResume ? (
            <>
              <Play size={14} /> Resume timer
            </>
          ) : (
            <>
              <Pause size={14} /> Pause timer
            </>
          )}
        </button>
      )}

      {showPaid && (
        <button
          type="button"
          className="btn mt-2 w-full border border-emerald-500 bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          onClick={onCollectPayment}
        >
          Paid · Cash / UPI split
        </button>
      )}

      {showEnd && (
        <button
          type="button"
          className={`btn mt-2 w-full px-3 py-2.5 text-sm font-semibold text-white ${
            timeUp
              ? 'border border-red-500 bg-red-600 hover:bg-red-700'
              : 'border border-orange-400 bg-orange-500 hover:bg-orange-600'
          }`}
          onClick={onEnd}
        >
          <Square size={14} /> End session · see hours & set amount
        </button>
      )}
    </article>
  )
}
