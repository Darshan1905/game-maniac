import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { IndianRupee, X } from 'lucide-react'
import type { SessionStatus } from '../types'

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

type SettleMode = 'Paid' | 'Pending' | 'Credit'

export function MarkPaidDialog({
  name,
  billTotal,
  onClose,
  onConfirm,
}: {
  name: string
  billTotal: number
  onClose: () => void
  onConfirm: (payload: {
    status: SessionStatus
    alreadyPaid: number
    cashPaid: number
    upiPaid: number
    pending: number
    credit: number
  }) => Promise<void>
}) {
  const [mode, setMode] = useState<SettleMode>('Paid')
  const [alreadyPaid, setAlreadyPaid] = useState(0)
  const [pendingAmount, setPendingAmount] = useState(0)
  const [creditAmount, setCreditAmount] = useState(0)
  const [cashPaid, setCashPaid] = useState(billTotal)
  const [upiPaid, setUpiPaid] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remaining = useMemo(
    () => Math.max(0, Math.round((billTotal - alreadyPaid) * 100) / 100),
    [billTotal, alreadyPaid],
  )
  const collectTotal = cashPaid + upiPaid
  const grandTotal = alreadyPaid + collectTotal

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  function applyAlreadyPaid(paid: number) {
    const next = Math.min(billTotal, Math.max(0, paid))
    setAlreadyPaid(next)
    const left = Math.max(0, Math.round((billTotal - next) * 100) / 100)
    if (mode === 'Paid') {
      setCashPaid(left)
      setUpiPaid(0)
      setPendingAmount(0)
      setCreditAmount(0)
    } else if (mode === 'Pending') {
      setPendingAmount(left)
      setCreditAmount(0)
      setCashPaid(0)
      setUpiPaid(0)
    } else {
      setCreditAmount(left)
      setPendingAmount(0)
      setCashPaid(0)
      setUpiPaid(0)
    }
  }

  function switchMode(next: SettleMode) {
    setMode(next)
    setError(null)
    const left = Math.max(0, Math.round((billTotal - alreadyPaid) * 100) / 100)
    if (next === 'Paid') {
      setCashPaid(left)
      setUpiPaid(0)
      setPendingAmount(0)
      setCreditAmount(0)
    } else if (next === 'Pending') {
      setPendingAmount(left)
      setCreditAmount(0)
      setCashPaid(0)
      setUpiPaid(0)
    } else {
      setCreditAmount(left)
      setPendingAmount(0)
      setCashPaid(0)
      setUpiPaid(0)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (alreadyPaid < 0 || alreadyPaid > billTotal + 0.01) {
      setError(`Already paid must be between ₹0 and ₹${billTotal}`)
      return
    }

    if (mode === 'Paid') {
      if (remaining > 0 && collectTotal <= 0) {
        setError('Enter cash and/or UPI for the remaining amount')
        return
      }
      if (Math.abs(collectTotal - remaining) > 0.01) {
        setError(
          remaining === 0
            ? 'Remaining is ₹0 — leave Cash and UPI at 0'
            : `Cash + UPI must equal remaining ₹${remaining} (now ₹${collectTotal})`,
        )
        return
      }
      if (Math.abs(grandTotal - billTotal) > 0.01) {
        setError(`Already paid + Cash + UPI must equal bill ₹${billTotal}`)
        return
      }
    }

    setSaving(true)
    setError(null)
    try {
      await onConfirm({
        status: mode,
        alreadyPaid,
        cashPaid: mode === 'Paid' ? cashPaid : 0,
        upiPaid: mode === 'Paid' ? upiPaid : 0,
        pending: mode === 'Pending' ? pendingAmount || remaining : 0,
        credit: mode === 'Credit' ? creditAmount || remaining : 0,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save payment')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] sm:rounded-2xl sm:pb-0"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div>
            <h2 className="text-lg font-semibold">Collect payment</h2>
            <p className="text-sm text-[var(--muted)]">{name}</p>
          </div>
          <button type="button" className="btn btn-ghost p-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 px-4 py-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800/80">
              Bill total
            </div>
            <div className="money text-3xl font-bold text-emerald-950">₹{billTotal}</div>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-soft)] p-1">
            {(['Paid', 'Pending', 'Credit'] as SettleMode[]).map((option) => (
              <button
                key={option}
                type="button"
                className={`rounded-lg px-2 py-2 text-sm font-semibold ${
                  mode === option ? 'bg-white shadow-sm' : 'text-[var(--muted)]'
                }`}
                onClick={() => switchMode(option)}
              >
                {option}
              </button>
            ))}
          </div>

          <div>
            <label className="field-label" htmlFor="already-paid">
              Already paid (₹)
            </label>
            <input
              id="already-paid"
              type="number"
              min={0}
              max={billTotal}
              className="field text-lg font-semibold"
              value={alreadyPaid || ''}
              onChange={(e) => applyAlreadyPaid(num(e.target.value))}
              autoFocus
            />
            <p className="mt-1 text-xs text-[var(--muted)]">
              Remaining ₹{remaining}
              {mode === 'Pending'
                ? ' → saved as Pending'
                : mode === 'Credit'
                  ? ' → saved as Credit'
                  : ' → collect as Cash / UPI'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="pending-amount">
                Pending (₹)
              </label>
              <input
                id="pending-amount"
                type="number"
                min={0}
                className="field text-lg font-semibold"
                value={pendingAmount || ''}
                onChange={(e) => {
                  const amount = num(e.target.value)
                  setPendingAmount(amount)
                  setCreditAmount(0)
                  setMode('Pending')
                  setCashPaid(0)
                  setUpiPaid(0)
                }}
                placeholder="0"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="credit-amount">
                Credit (₹)
              </label>
              <input
                id="credit-amount"
                type="number"
                min={0}
                className="field text-lg font-semibold"
                value={creditAmount || ''}
                onChange={(e) => {
                  const amount = num(e.target.value)
                  setCreditAmount(amount)
                  setPendingAmount(0)
                  setMode('Credit')
                  setCashPaid(0)
                  setUpiPaid(0)
                }}
                placeholder="0"
              />
            </div>
          </div>

          {mode === 'Paid' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="cash-paid">
                  Cash (₹)
                </label>
                <input
                  id="cash-paid"
                  type="number"
                  min={0}
                  className="field text-lg font-semibold"
                  value={cashPaid || ''}
                  onChange={(e) => {
                    const cash = num(e.target.value)
                    setCashPaid(cash)
                    setUpiPaid(Math.max(0, remaining - cash))
                    setPendingAmount(0)
                    setCreditAmount(0)
                  }}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="upi-paid">
                  UPI (₹)
                </label>
                <input
                  id="upi-paid"
                  type="number"
                  min={0}
                  className="field text-lg font-semibold"
                  value={upiPaid || ''}
                  onChange={(e) => {
                    const upi = num(e.target.value)
                    setUpiPaid(upi)
                    setCashPaid(Math.max(0, remaining - upi))
                    setPendingAmount(0)
                    setCreditAmount(0)
                  }}
                />
              </div>
            </div>
          )}

          {mode === 'Paid' && (
            <div className="space-y-1.5 rounded-xl bg-[var(--bg)] px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Cash + UPI</span>
                <span
                  className={`money font-bold ${
                    Math.abs(collectTotal - remaining) < 0.01 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  ₹{collectTotal}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Already + Cash + UPI</span>
                <span
                  className={`money font-bold ${
                    Math.abs(grandTotal - billTotal) < 0.01 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  ₹{grandTotal}
                </span>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        </div>

        <div className="flex gap-2 border-t border-[var(--line)] p-4">
          <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="btn flex-1 border border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700"
            disabled={saving}
          >
            <IndianRupee size={14} />
            {saving
              ? 'Saving…'
              : mode === 'Paid'
                ? 'Mark paid'
                : mode === 'Pending'
                  ? 'Save pending'
                  : 'Save credit'}
          </button>
        </div>
      </form>
    </div>
  )
}
