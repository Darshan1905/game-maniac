import { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { todayKey } from '../lib/businessDay'
import { useExpenses } from '../hooks/useExpenses'
import type { Expense, ExpensePaymentMode } from '../types'

const SUGGESTED_CATEGORIES = [
  'Rent',
  'Electricity',
  'Internet',
  'Salary',
  'Stock',
  'Maintenance',
  'Misc',
]

const SUGGESTED_BANKS = ['HDFC', 'SBI', 'ICICI', 'Axis', 'Kotak', 'BOB', 'Yes Bank', 'Cash']

function num(value: string) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function formatDay(date: string) {
  try {
    return format(parseISO(date), 'dd MMM yyyy')
  } catch {
    return date
  }
}

export function ExpenseManager({ initialDate }: { initialDate?: string }) {
  const { expenses, loading, banks, categories, upsert, remove } = useExpenses()
  const [editing, setEditing] = useState<Expense | null>(null)
  const [date, setDate] = useState(initialDate || todayKey())
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [amount, setAmount] = useState(0)
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>('Cash')
  const [bank, setBank] = useState('')
  const [note, setNote] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [filterMonth, setFilterMonth] = useState(() => date.slice(0, 7))

  const categoryOptions = useMemo(() => {
    const set = new Set([...SUGGESTED_CATEGORIES, ...categories])
    return Array.from(set)
  }, [categories])

  const bankOptions = useMemo(() => {
    const set = new Set([...SUGGESTED_BANKS, ...banks])
    return Array.from(set)
  }, [banks])

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.date.startsWith(filterMonth)),
    [expenses, filterMonth],
  )

  const monthTotal = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0),
    [monthExpenses],
  )

  function resetForm() {
    setEditing(null)
    setTitle('')
    setCategory('')
    setAmount(0)
    setPaymentMode('Cash')
    setBank('')
    setNote('')
    setDate(initialDate || todayKey())
  }

  function startEdit(expense: Expense) {
    setEditing(expense)
    setDate(expense.date)
    setTitle(expense.title)
    setCategory(expense.category)
    setAmount(expense.amount)
    setPaymentMode(expense.paymentMode)
    setBank(expense.bank)
    setNote(expense.note)
  }

  async function save() {
    if (!title.trim() || amount <= 0) {
      setMessage('Title and amount are required')
      return
    }
    if (paymentMode === 'UPI' && !bank.trim()) {
      setMessage('Select or enter the bank used for UPI')
      return
    }
    await upsert(
      {
        date,
        title: title.trim(),
        category: category.trim(),
        amount,
        paymentMode,
        bank: bank.trim() || (paymentMode === 'Cash' ? 'Cash' : ''),
        note: note.trim(),
      },
      editing?.id,
    )
    setMessage(editing ? 'Updated' : 'Expense added')
    resetForm()
    setFilterMonth(date.slice(0, 7))
    setTimeout(() => setMessage(null), 1500)
  }

  async function handleRemove(id: string) {
    if (!confirm('Delete this expense?')) return
    await remove(id)
    if (editing?.id === id) resetForm()
  }

  return (
    <div className="space-y-4">
      <section className="surface p-4">
        <div className="mb-1 flex items-center gap-2">
          <Wallet size={18} className="text-[var(--accent-strong)]" />
          <h2 className="text-lg font-semibold">{editing ? 'Edit expense' : 'Add expense'}</h2>
        </div>
        <p className="mb-3 text-sm text-[var(--muted)]">
          Track rent, stock, salary, bills — Cash / UPI and which bank paid
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="exp-date">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              className="field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="exp-amount">
              Amount (₹)
            </label>
            <input
              id="exp-amount"
              type="number"
              min={0}
              step={1}
              className="field"
              value={amount || ''}
              onChange={(e) => setAmount(num(e.target.value))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="exp-title">
              What for
            </label>
            <input
              id="exp-title"
              className="field"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Electricity bill, Soft drinks stock"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="exp-category">
              Category
            </label>
            <input
              id="exp-category"
              className="field"
              list="exp-category-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Rent, Stock, Salary…"
            />
            <datalist id="exp-category-list">
              {categoryOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="field-label" htmlFor="exp-mode">
              Paid by
            </label>
            <select
              id="exp-mode"
              className="field"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as ExpensePaymentMode)}
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="exp-bank">
              Bank {paymentMode === 'UPI' ? '(required)' : '(optional)'}
            </label>
            <input
              id="exp-bank"
              className="field"
              list="exp-bank-list"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              placeholder={paymentMode === 'UPI' ? 'e.g. HDFC, SBI' : 'Cash drawer or bank'}
            />
            <datalist id="exp-bank-list">
              {bankOptions.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="exp-note">
              Note (optional)
            </label>
            <input
              id="exp-note"
              className="field"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Vendor, bill no., etc."
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => void save()}>
            <Plus size={16} />
            {editing ? 'Update expense' : 'Add expense'}
          </button>
          {editing && (
            <button type="button" className="btn btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
          {message && <span className="text-sm text-[var(--ok)]">{message}</span>}
        </div>
      </section>

      <section className="surface p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-semibold">Expenses this month</h3>
            <p className="text-sm text-[var(--muted)]">
              {monthExpenses.length} entr{monthExpenses.length === 1 ? 'y' : 'ies'} · ₹{monthTotal}
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="exp-month">
              Month
            </label>
            <input
              id="exp-month"
              type="month"
              className="field py-2"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p className="mt-3 text-sm text-[var(--muted)]">Loading…</p>
        ) : monthExpenses.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No expenses in this month yet.</p>
        ) : (
          <div className="mt-3 max-h-[28rem] space-y-2 overflow-y-auto">
            {monthExpenses.map((expense) => (
              <div
                key={expense.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[var(--line)] bg-white px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="font-semibold">{expense.title}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {formatDay(expense.date)}
                    {expense.category ? ` · ${expense.category}` : ''}
                    {' · '}
                    {expense.paymentMode}
                    {expense.bank ? ` · ${expense.bank}` : ''}
                    {expense.note ? ` · ${expense.note}` : ''}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <div className="money mr-1 text-base font-bold">₹{expense.amount}</div>
                  <button
                    type="button"
                    className="btn btn-ghost p-2"
                    onClick={() => startEdit(expense)}
                    aria-label="Edit expense"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost p-2 text-red-600"
                    onClick={() => void handleRemove(expense.id)}
                    aria-label="Delete expense"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
