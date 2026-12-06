import { useEffect, useMemo, useState } from 'react'
import { uid } from '../lib/defaults'
import { removeExpense, saveExpense, subscribeExpenses } from '../lib/storage'
import type { Expense, ExpenseInput } from '../types'

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsub = subscribeExpenses(
      (data) => {
        setExpenses(data)
        setLoading(false)
        setError(null)
      },
      (err) => {
        setError(err.message)
        setLoading(false)
      },
    )
    return unsub
  }, [])

  const banks = useMemo(() => {
    const set = new Set<string>()
    for (const e of expenses) {
      const bank = e.bank.trim()
      if (bank) set.add(bank)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [expenses])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const e of expenses) {
      const cat = e.category.trim()
      if (cat) set.add(cat)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [expenses])

  function forMonth(monthKey: string) {
    return expenses.filter((e) => e.date.startsWith(monthKey))
  }

  function forDate(date: string) {
    return expenses.filter((e) => e.date === date)
  }

  async function upsert(input: ExpenseInput, id?: string) {
    const now = Date.now()
    const existing = id ? expenses.find((e) => e.id === id) : undefined
    const expense: Expense = {
      ...input,
      title: input.title.trim(),
      category: (input.category || '').trim(),
      bank: (input.bank || '').trim(),
      note: (input.note || '').trim(),
      amount: Math.max(0, Number(input.amount) || 0),
      paymentMode: input.paymentMode === 'UPI' ? 'UPI' : 'Cash',
      id: id || uid(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await saveExpense(expense)
    return expense
  }

  async function remove(id: string) {
    await removeExpense(id)
  }

  return {
    expenses,
    loading,
    error,
    banks,
    categories,
    forMonth,
    forDate,
    upsert,
    remove,
  }
}
