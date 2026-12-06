import { useEffect, useMemo, useState } from 'react'
import { Square, X } from 'lucide-react'
import {
  formatPlayed,
  formatTime12,
  getSessionBounds,
  nowTimeValue,
  playedMsForSession,
} from '../lib/time'
import type { Session } from '../types'
import { saleLinesTotal } from '../types'

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function EndSessionDialog({
  session,
  now,
  onClose,
  onConfirm,
}: {
  session: Session
  now: Date
  onClose: () => void
  onConfirm: (payload: {
    endTime: string
    price: number
    drinks: number
    food: number
    chips: number
  }) => Promise<void>
}) {
  const initialDrinks = saleLinesTotal(session.drinkLines) || session.drinks || 0
  const initialFood = saleLinesTotal(session.foodLines) || session.food || 0
  const [price, setPrice] = useState(session.price || 0)
  const [drinks, setDrinks] = useState(initialDrinks)
  const [food, setFood] = useState(initialFood)
  const [chips, setChips] = useState(session.chips || 0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const endTime = nowTimeValue(now)
  const played = useMemo(() => {
    // Fold current pause into pausedMs so billable hours exclude the break
    const foldedPause =
      (session.pausedMs || 0) +
      (session.pausedAt ? Math.max(0, now.getTime() - session.pausedAt) : 0)
    const live = playedMsForSession(
      { ...session, endTime, pausedAt: null, pausedMs: foldedPause },
      now,
    )
    if (live != null) return formatPlayed(live)
    const bounds = getSessionBounds({ ...session, endTime })
    if (!bounds?.end) {
      const startBounds = getSessionBounds(session)
      if (!startBounds) return formatPlayed(0)
      return formatPlayed(Math.max(0, now.getTime() - startBounds.start.getTime() - foldedPause))
    }
    return formatPlayed(
      Math.max(0, bounds.end.getTime() - bounds.start.getTime() - foldedPause),
    )
  }, [session, endTime, now])

  const total = (price || 0) + (drinks || 0) + (chips || 0) + (food || 0)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onConfirm({ endTime, price, drinks, food, chips })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not end session')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="flex max-h-[min(92svh,100dvh)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] sm:rounded-2xl sm:pb-0"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div>
            <h2 className="text-lg font-semibold">End session</h2>
            <p className="text-sm text-[var(--muted)]">
              {session.name} · {session.console}
            </p>
          </div>
          <button type="button" className="btn btn-ghost p-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-4">
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-orange-800/80">
              Total played
            </div>
            <div className="mt-1 flex items-end justify-between gap-3">
              <div>
                <div className="money text-3xl font-bold text-orange-950">{played.label}</div>
                <div className="mt-0.5 text-sm font-medium text-orange-900/80">
                  {played.hours} hour{played.hours === 1 ? '' : 's'}
                </div>
              </div>
              <div className="text-right text-xs text-orange-900/70">
                <div>
                  {formatTime12(session.startTime)} → {formatTime12(endTime)}
                </div>
                <div className="mt-0.5">System frees now</div>
              </div>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="end-price">
              Play amount (₹)
            </label>
            <input
              id="end-price"
              type="number"
              min={0}
              className="field text-lg font-semibold"
              value={price || ''}
              onChange={(e) => setPrice(num(e.target.value))}
              placeholder="Final play charge"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="end-drinks">
                Drinks (₹)
              </label>
              <input
                id="end-drinks"
                type="number"
                min={0}
                className="field text-lg font-semibold"
                value={drinks || ''}
                onChange={(e) => setDrinks(num(e.target.value))}
                placeholder="0"
              />
              {initialDrinks > 0 && (
                <p className="mt-1 text-[11px] text-[var(--muted)]">From order · editable</p>
              )}
            </div>
            <div>
              <label className="field-label" htmlFor="end-food">
                Food (₹)
              </label>
              <input
                id="end-food"
                type="number"
                min={0}
                className="field text-lg font-semibold"
                value={food || ''}
                onChange={(e) => setFood(num(e.target.value))}
                placeholder="0"
              />
              {initialFood > 0 && (
                <p className="mt-1 text-[11px] text-[var(--muted)]">From order · editable</p>
              )}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="end-chips">
              Chips / other (₹)
            </label>
            <input
              id="end-chips"
              type="number"
              min={0}
              className="field"
              value={chips || ''}
              onChange={(e) => setChips(num(e.target.value))}
              placeholder="0"
            />
          </div>

          <div className="rounded-xl bg-[var(--accent-soft)] px-4 py-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-strong)]">
              Bill total
            </div>
            <div className="money text-2xl font-bold text-[var(--accent-strong)]">₹{total}</div>
            <div className="mt-1 text-xs text-[var(--accent-strong)]/80">
              Play ₹{price || 0}
              {drinks ? ` · Drinks ₹${drinks}` : ''}
              {food ? ` · Food ₹${food}` : ''}
              {chips ? ` · Chips ₹${chips}` : ''}
            </div>
          </div>

          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        </div>

        <div className="flex gap-2 border-t border-[var(--line)] p-4">
          <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn flex-1 border border-orange-400 bg-orange-500 text-white hover:bg-orange-600"
            disabled={saving}
          >
            <Square size={14} />
            {saving ? 'Ending…' : 'End & free system'}
          </button>
        </div>
      </form>
    </div>
  )
}
