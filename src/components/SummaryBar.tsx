import type { useSessions } from '../hooks/useSessions'

type Summary = ReturnType<typeof useSessions>['summary']

export function SummaryBar({ summary }: { summary: Summary }) {
  const items = [
    { label: 'Total', value: summary.total, color: 'var(--ink)' },
    { label: 'Cash', value: summary.cash, color: 'var(--cash)' },
    { label: 'UPI', value: summary.upi, color: 'var(--upi)' },
    { label: 'Pending', value: summary.pending, color: 'var(--pending)' },
    { label: 'Credit', value: summary.credit, color: 'var(--credit)' },
  ]

  return (
    <div className="surface rise grid grid-cols-2 gap-2 p-3 sm:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl bg-[var(--bg)] px-3 py-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            {item.label}
          </div>
          <div className="money mt-1 text-lg font-semibold" style={{ color: item.color }}>
            ₹{item.value}
          </div>
        </div>
      ))}
    </div>
  )
}
