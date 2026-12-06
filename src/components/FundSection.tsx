import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { format, parseISO } from 'date-fns'
import { Lock, LockOpen, Pencil, Plus, Trash2, Vault } from 'lucide-react'
import { dailyFundRows, fundBalance, monthPnL, playerPayments } from '../lib/analytics'
import { todayKey } from '../lib/businessDay'
import { currentMonthKey, monthRange } from '../lib/customers'
import { loadSessionsInRange } from '../lib/storage'
import type { FundEntry, FundEntryKind, Session } from '../types'
import { useExpenses } from '../hooks/useExpenses'
import { useFundEntries } from '../hooks/useFundEntries'

const FUND_PASSWORD = 'Game@2k26'
const FUND_UNLOCK_KEY = 'gz_fund_unlocked'

function formatDayLabel(date: string) {
  try {
    return format(parseISO(date), 'EEEE · dd MMM yyyy')
  } catch {
    return date
  }
}

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

export function FundSection() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem(FUND_UNLOCK_KEY) === '1',
  )
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [month, setMonth] = useState(() => currentMonthKey())
  const [monthSessions, setMonthSessions] = useState<Session[]>([])
  const [allSessions, setAllSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(false)
  const { expenses, forMonth } = useExpenses()
  const { entries, forMonth: fundForMonth, upsert, remove } = useFundEntries()
  const monthExpenses = useMemo(() => forMonth(month), [forMonth, month])
  const monthFundEntries = useMemo(() => fundForMonth(month), [fundForMonth, month])

  const [editing, setEditing] = useState<FundEntry | null>(null)
  const [entryDate, setEntryDate] = useState(todayKey())
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState(0)
  const [kind, setKind] = useState<FundEntryKind>('add')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!unlocked) return
    let cancelled = false
    setLoading(true)
    const { start, end } = monthRange(month)
    const allStart = '2024-01-01'
    const allEnd = format(new Date(), 'yyyy-MM-dd')
    void Promise.all([
      loadSessionsInRange(start, end),
      loadSessionsInRange(allStart, allEnd),
    ]).then(([monthRows, allRows]) => {
      if (cancelled) return
      setMonthSessions(monthRows)
      setAllSessions(allRows)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [unlocked, month])

  const pnl = useMemo(() => monthPnL(monthSessions, monthExpenses), [monthSessions, monthExpenses])
  const monthPlayers = useMemo(() => playerPayments(monthSessions), [monthSessions])
  const monthTotal = useMemo(
    () => monthPlayers.reduce((sum, p) => sum + p.amount, 0),
    [monthPlayers],
  )
  const days = useMemo(
    () => dailyFundRows(monthSessions, monthExpenses, monthFundEntries),
    [monthSessions, monthExpenses, monthFundEntries],
  )
  const fund = useMemo(
    () => fundBalance(allSessions, expenses, entries),
    [allSessions, expenses, entries],
  )
  const monthFund = useMemo(
    () => fundBalance(monthSessions, monthExpenses, monthFundEntries),
    [monthSessions, monthExpenses, monthFundEntries],
  )

  function unlock(e: FormEvent) {
    e.preventDefault()
    if (password === FUND_PASSWORD) {
      sessionStorage.setItem(FUND_UNLOCK_KEY, '1')
      setUnlocked(true)
      setPassword('')
      setError(null)
      return
    }
    setError('Wrong password')
    setPassword('')
  }

  function lock() {
    sessionStorage.removeItem(FUND_UNLOCK_KEY)
    setUnlocked(false)
    setPassword('')
    setError(null)
  }

  function resetEntryForm() {
    setEditing(null)
    setEntryDate(todayKey())
    setTitle('')
    setAmount(0)
    setKind('add')
    setNote('')
  }

  function startEdit(entry: FundEntry) {
    setEditing(entry)
    setEntryDate(entry.date)
    setTitle(entry.title)
    setAmount(entry.amount)
    setKind(entry.kind)
    setNote(entry.note)
  }

  async function saveEntry() {
    if (!title.trim() || amount <= 0) {
      setMessage('Title and amount are required')
      return
    }
    await upsert(
      {
        date: entryDate,
        title: title.trim(),
        amount,
        kind,
        note: note.trim(),
      },
      editing?.id,
    )
    setMessage(editing ? 'Updated' : 'Added to fund')
    resetEntryForm()
    setMonth(entryDate.slice(0, 7))
    window.setTimeout(() => setMessage(null), 1500)
  }

  async function handleRemove(id: string) {
    if (!confirm('Delete this fund entry?')) return
    await remove(id)
    if (editing?.id === id) resetEntryForm()
  }

  if (!unlocked) {
    return (
      <section className="surface mx-auto max-w-md p-5">
        <div className="mb-4 flex items-center gap-2">
          <Lock size={18} className="text-[var(--accent-strong)]" />
          <div>
            <h2 className="text-lg font-semibold">Fund</h2>
            <p className="text-sm text-[var(--muted)]">Enter password to open monthly fund</p>
          </div>
        </div>
        <form className="space-y-3" onSubmit={unlock}>
          <div>
            <label className="field-label" htmlFor="fund-password">
              Password
            </label>
            <input
              id="fund-password"
              type="password"
              className="field"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              placeholder="••••••••"
              autoComplete="current-password"
              autoFocus
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn btn-primary w-full">
            Unlock Fund
          </button>
        </form>
      </section>
    )
  }

  return (
    <div className="space-y-4">
      <section className="surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <Vault size={18} className="mt-0.5 text-[var(--accent-strong)]" />
            <div>
              <h2 className="text-lg font-semibold">Fund</h2>
              <p className="text-sm text-[var(--muted)]">
                Revenue + manual add · expenses + manual remove
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-ghost px-3 py-2 text-sm" onClick={lock}>
            <LockOpen size={15} />
            Lock
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Fund balance
            </div>
            <div
              className={`money mt-1 text-2xl font-bold ${
                fund.balance >= 0 ? 'text-[var(--ok)]' : 'text-red-700'
              }`}
            >
              ₹{fund.balance}
            </div>
            <div className="text-[11px] text-[var(--muted)]">All-time pot</div>
          </div>
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Revenue in
            </div>
            <div className="money mt-1 text-xl font-bold">₹{fund.revenue}</div>
          </div>
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Expenses out
            </div>
            <div className="money mt-1 text-xl font-bold text-red-700">₹{fund.expenses}</div>
          </div>
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Manual ±
            </div>
            <div
              className={`money mt-1 text-xl font-bold ${
                fund.manual >= 0 ? 'text-[var(--ok)]' : 'text-red-700'
              }`}
            >
              ₹{fund.manual}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              +₹{fund.manualAdd} · −₹{fund.manualRemove}
            </div>
          </div>
        </div>
      </section>

      <section className="surface p-4">
        <h3 className="font-semibold">{editing ? 'Edit fund entry' : 'Add / edit fund'}</h3>
        <p className="mb-3 text-sm text-[var(--muted)]">
          Manually add money into the fund or remove money from it
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="fund-entry-date">
              Date
            </label>
            <input
              id="fund-entry-date"
              type="date"
              className="field"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="fund-entry-kind">
              Type
            </label>
            <select
              id="fund-entry-kind"
              className="field"
              value={kind}
              onChange={(e) => setKind(e.target.value as FundEntryKind)}
            >
              <option value="add">Add to fund</option>
              <option value="remove">Remove from fund</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="fund-entry-title">
              Title
            </label>
            <input
              id="fund-entry-title"
              className="field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Opening cash, Owner top-up, Withdraw"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="fund-entry-amount">
              Amount (₹)
            </label>
            <input
              id="fund-entry-amount"
              type="number"
              min={0}
              className="field"
              value={amount || ''}
              onChange={(e) => setAmount(num(e.target.value))}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="fund-entry-note">
              Note (optional)
            </label>
            <input
              id="fund-entry-note"
              className="field"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => void saveEntry()}>
            <Plus size={16} />
            {editing ? 'Update entry' : kind === 'add' ? 'Add to fund' : 'Remove from fund'}
          </button>
          {editing && (
            <button type="button" className="btn btn-ghost" onClick={resetEntryForm}>
              Cancel
            </button>
          )}
          {message && <span className="text-sm text-[var(--ok)]">{message}</span>}
        </div>

        {monthFundEntries.length > 0 && (
          <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Manual entries this month
            </div>
            {monthFundEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold">{entry.title}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {formatDayLabel(entry.date)} · {entry.kind === 'add' ? 'Add' : 'Remove'}
                    {entry.note ? ` · ${entry.note}` : ''}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div
                    className={`money mr-1 font-bold ${
                      entry.kind === 'add' ? 'text-[var(--ok)]' : 'text-red-700'
                    }`}
                  >
                    {entry.kind === 'add' ? '+' : '−'}₹{entry.amount}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost p-2"
                    onClick={() => startEdit(entry)}
                    aria-label="Edit fund entry"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost p-2 text-red-600"
                    onClick={() => void handleRemove(entry.id)}
                    aria-label="Delete fund entry"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-semibold">Month P&L</h3>
            <p className="text-sm text-[var(--muted)]">
              This month: +₹{monthFund.revenue} · −₹{monthFund.expenses} · manual ₹
              {monthFund.manual} · net ₹{monthFund.balance}
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="fund-month">
              Month
            </label>
            <input
              id="fund-month"
              type="month"
              className="field py-2"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            { label: 'Revenue', value: `₹${pnl.totalRevenue}`, color: 'text-[var(--ink)]' },
            { label: 'Gross profit', value: `₹${pnl.grossProfit}`, color: 'text-[var(--ok)]' },
            {
              label: 'Expenses',
              value: `₹${pnl.expenseTotal}`,
              color: 'text-red-700',
              sub: `${pnl.expenseCount} entries`,
            },
            {
              label: 'Net P&L',
              value: `₹${pnl.netProfit}`,
              color: pnl.netProfit >= 0 ? 'text-[var(--ok)]' : 'text-red-700',
            },
            {
              label: 'Expense Cash / UPI',
              value: `₹${pnl.expenseCash} / ₹${pnl.expenseUpi}`,
              color: 'text-[var(--ink)]',
            },
            {
              label: 'Customers',
              value: String(monthPlayers.length),
              color: 'text-[var(--ink)]',
            },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-[var(--bg)] px-3 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                {item.label}
              </div>
              <div className={`money mt-1 text-xl font-bold ${item.color}`}>{item.value}</div>
              {'sub' in item && item.sub ? (
                <div className="text-[11px] text-[var(--muted)]">{item.sub}</div>
              ) : null}
            </div>
          ))}
        </div>

        {pnl.expenseByCategory.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Expenses by category
            </div>
            {pnl.expenseByCategory.map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm"
              >
                <span>{row.name}</span>
                <span className="money font-semibold">₹{row.amount}</span>
              </div>
            ))}
          </div>
        )}
        {loading && <p className="mt-3 text-sm text-[var(--muted)]">Loading month…</p>}
      </section>

      <section className="surface p-4">
        <h3 className="font-semibold">Everyday revenue</h3>
        <p className="mb-3 text-sm text-[var(--muted)]">
          Each day · weekday · revenue · expense · manual · net
        </p>
        {loading ? (
          <p className="text-sm text-[var(--muted)]">Loading days…</p>
        ) : days.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No revenue, expenses, or fund entries this month.</p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {days.map((day) => (
              <div
                key={day.date}
                className="flex items-start justify-between gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold">{formatDayLabel(day.date)}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {day.sessions} session{day.sessions === 1 ? '' : 's'}
                    {day.expenseCount
                      ? ` · ${day.expenseCount} expense${day.expenseCount === 1 ? '' : 's'}`
                      : ''}
                    {day.manualCount
                      ? ` · ${day.manualCount} manual`
                      : ''}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="money font-bold text-[var(--ok)]">+₹{day.revenue}</div>
                  <div className="money text-xs text-red-700">−₹{day.expense}</div>
                  {day.manual !== 0 && (
                    <div
                      className={`money text-xs ${
                        day.manual >= 0 ? 'text-[var(--ok)]' : 'text-red-700'
                      }`}
                    >
                      manual {day.manual >= 0 ? '+' : ''}₹{day.manual}
                    </div>
                  )}
                  <div
                    className={`money text-xs font-semibold ${
                      day.net >= 0 ? 'text-[var(--ink)]' : 'text-red-700'
                    }`}
                  >
                    net ₹{day.net}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface p-4">
        <h3 className="font-semibold">Customer month report</h3>
        <p className="text-sm text-[var(--muted)]">
          Who spent how much this month — loyalty / benefits
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Month revenue
            </div>
            <div className="money mt-1 text-xl font-bold">₹{monthTotal}</div>
          </div>
          <div className="rounded-xl bg-[var(--bg)] px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Customers
            </div>
            <div className="money mt-1 text-xl font-bold">{monthPlayers.length}</div>
          </div>
        </div>
        {loading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading month…</p>
        ) : monthPlayers.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No customer sessions in this month.</p>
        ) : (
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {monthPlayers.map((p, index) => (
              <div
                key={p.name}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-semibold">
                    #{index + 1} {p.name}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {p.visits} visit{p.visits === 1 ? '' : 's'} · {p.days} day
                    {p.days === 1 ? '' : 's'} · Play ₹{p.play} · Drinks ₹{p.drinks} · Food ₹{p.food}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="money text-base font-bold">₹{p.amount}</div>
                  <div className="text-[11px] text-[var(--ok)]">profit ₹{Math.round(p.profit)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
