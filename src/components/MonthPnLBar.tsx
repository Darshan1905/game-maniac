import { useEffect, useMemo, useState } from 'react'
import { monthPnL } from '../lib/analytics'
import { currentMonthKey, monthRange } from '../lib/customers'
import { loadSessionsInRange } from '../lib/storage'
import type { Session } from '../types'
import { useExpenses } from '../hooks/useExpenses'

export function MonthPnLBar() {
  const month = currentMonthKey()
  const { forMonth } = useExpenses()
  const monthExpenses = useMemo(() => forMonth(month), [forMonth, month])
  const [sessions, setSessions] = useState<Session[]>([])

  useEffect(() => {
    let cancelled = false
    const { start, end } = monthRange(month)
    void loadSessionsInRange(start, end).then((rows) => {
      if (!cancelled) setSessions(rows)
    })
    return () => {
      cancelled = true
    }
  }, [month])

  const pnl = useMemo(() => monthPnL(sessions, monthExpenses), [sessions, monthExpenses])

  const items = [
    { label: 'Month revenue', value: `₹${pnl.totalRevenue}`, color: 'var(--ink)' },
    { label: 'Gross profit', value: `₹${pnl.grossProfit}`, color: 'var(--ok)' },
    {
      label: 'Expenses',
      value: `₹${pnl.expenseTotal}`,
      color: '#b91c1c',
      hint: `${pnl.expenseCount} entries`,
    },
    {
      label: 'Net P&L',
      value: `₹${pnl.netProfit}`,
      color: pnl.netProfit >= 0 ? 'var(--ok)' : '#b91c1c',
    },
  ]

  return (
    <div className="surface rise grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl bg-[var(--bg)] px-3 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {item.label}
          </div>
          <div className="money mt-1 text-lg font-semibold" style={{ color: item.color }}>
            {item.value}
          </div>
          {'hint' in item && item.hint ? (
            <div className="text-[11px] text-[var(--muted)]">{item.hint}</div>
          ) : null}
        </div>
      ))}
    </div>
  )
}
