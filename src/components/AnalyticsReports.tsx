import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  dayProfitReport,
  paymentMix,
  playerPayments,
  revenueByHour,
  systemUsage,
} from '../lib/analytics'
import { todayKey } from '../lib/businessDay'
import { useSessions } from '../hooks/useSessions'

export function AnalyticsReports({ initialDate }: { initialDate: string }) {
  const [date, setDate] = useState(initialDate || todayKey())
  const { sessions, summary, loading } = useSessions(date)

  const players = useMemo(() => playerPayments(sessions).slice(0, 10), [sessions])
  const systems = useMemo(() => systemUsage(sessions).slice(0, 10), [sessions])
  const mix = useMemo(() => paymentMix(sessions), [sessions])
  const hourly = useMemo(() => revenueByHour(sessions), [sessions])
  const profit = useMemo(() => dayProfitReport(sessions), [sessions])
  const systemsByUsage = useMemo(
    () => [...systems].sort((a, b) => b.count - a.count || b.revenue - a.revenue),
    [systems],
  )

  return (
    <div className="space-y-4">
      <section className="surface p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Day reports & charts</h2>
            <p className="text-sm text-[var(--muted)]">
              Play · drinks · food profit, customers, and systems
            </p>
          </div>
          <div>
            <label className="field-label" htmlFor="report-date">
              Day
            </label>
            <input
              id="report-date"
              type="date"
              className="field py-2"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          { label: 'Total revenue', value: profit.totalRevenue, color: 'text-[var(--ink)]' },
          { label: 'Total profit', value: profit.totalProfit, color: 'text-[var(--ok)]' },
          { label: 'Play profit', value: profit.playProfit, color: 'text-[var(--accent-strong)]' },
          { label: 'Drinks profit', value: profit.drinksProfit, color: 'text-[var(--upi)]' },
          { label: 'Food profit', value: profit.foodProfit, color: 'text-[var(--pending)]' },
          { label: 'Cash / UPI', value: `${summary.cash} / ${summary.upi}`, color: 'text-[var(--ink)]', raw: true },
        ].map((item) => (
          <div key={item.label} className="surface px-3 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              {item.label}
            </div>
            <div className={`money mt-1 text-xl font-bold ${item.color}`}>
              {'raw' in item && item.raw ? item.value : `₹${item.value}`}
            </div>
          </div>
        ))}
      </section>

      {loading && <p className="text-sm text-[var(--muted)]">Loading report…</p>}

      {!loading && sessions.length === 0 && (
        <div className="surface px-4 py-8 text-center text-sm text-[var(--muted)]">
          No data for this day yet.
        </div>
      )}

      {sessions.length > 0 && (
        <>
          <section className="surface p-4">
            <h3 className="mb-1 font-semibold">Profit by source</h3>
            <p className="mb-3 text-sm text-[var(--muted)]">
              Play is full fee · drinks = sell − buy · food = 20% margin
            </p>
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-[var(--bg)] px-3 py-2">
                <div className="text-xs text-[var(--muted)]">Play</div>
                <div className="money font-bold">₹{profit.playProfit}</div>
                <div className="text-[11px] text-[var(--muted)]">rev ₹{profit.playRevenue}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg)] px-3 py-2">
                <div className="text-xs text-[var(--muted)]">Drinks</div>
                <div className="money font-bold text-[var(--ok)]">₹{profit.drinksProfit}</div>
                <div className="text-[11px] text-[var(--muted)]">rev ₹{profit.drinksRevenue}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg)] px-3 py-2">
                <div className="text-xs text-[var(--muted)]">Food (20%)</div>
                <div className="money font-bold text-[var(--ok)]">₹{profit.foodProfit}</div>
                <div className="text-[11px] text-[var(--muted)]">rev ₹{profit.foodRevenue}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg)] px-3 py-2">
                <div className="text-xs text-[var(--muted)]">Chips / other</div>
                <div className="money font-bold">₹{profit.chipsRevenue}</div>
              </div>
            </div>
            {profit.chart.length > 0 && (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={profit.chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d5e0db" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value, name) => [
                        `₹${value}`,
                        name === 'profit' ? 'Profit' : 'Revenue',
                      ]}
                    />
                    <Bar dataKey="revenue" fill="#94a3b8" radius={[6, 6, 0, 0]} name="revenue" />
                    <Bar dataKey="profit" fill="#0f766e" radius={[6, 6, 0, 0]} name="profit" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className="surface p-4">
            <h3 className="mb-3 font-semibold">Revenue by hour</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d5e0db" />
                  <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#0f766e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-3 font-semibold">Payment mix</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mix}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {mix.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`₹${value}`, 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {mix.map((item) => (
                <span key={item.name} className="chip bg-[var(--bg)] text-[var(--ink)]">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: item.fill }}
                  />
                  {item.name} ₹{item.value}
                </span>
              ))}
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-1 font-semibold">Customers</h3>
            <p className="mb-3 text-sm text-[var(--muted)]">Who paid how much today</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={players} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d5e0db" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) => {
                      const label =
                        name === 'amount'
                          ? 'Total'
                          : name === 'profit'
                            ? 'Profit'
                            : String(name)
                      return [`₹${value}`, label]
                    }}
                  />
                  <Bar dataKey="amount" fill="#1d4ed8" radius={[0, 6, 6, 0]} name="amount" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 space-y-2">
              {players.map((p) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {p.visits} visit{p.visits === 1 ? '' : 's'} · Play ₹{p.play} · Drinks ₹
                      {p.drinks} · Food ₹{p.food}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="money font-semibold">₹{p.amount}</div>
                    <div className="text-xs text-[var(--ok)]">profit ₹{Math.round(p.profit)}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-1 font-semibold">Systems — best revenue</h3>
            <p className="mb-3 text-sm text-[var(--muted)]">Ranked by play revenue</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={systems}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d5e0db" />
                  <XAxis dataKey="console" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) => {
                      if (name === 'count') return [value, 'Sessions']
                      if (name === 'revenue') return [`₹${value}`, 'Play revenue']
                      return [value, String(name)]
                    }}
                  />
                  <Bar dataKey="count" fill="#b45309" radius={[6, 6, 0, 0]} name="count" />
                  <Bar dataKey="revenue" fill="#0f766e" radius={[6, 6, 0, 0]} name="revenue" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 space-y-2">
              {systems.map((s, index) => (
                <div
                  key={s.console}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">
                      #{index + 1} {s.console}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {s.count} sessions · {s.minutes} min
                    </div>
                  </div>
                  <div className="money font-semibold">₹{s.revenue}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface p-4">
            <h3 className="mb-1 font-semibold">Systems — used most</h3>
            <p className="mb-3 text-sm text-[var(--muted)]">Ranked by session count</p>
            <div className="space-y-2">
              {systemsByUsage.map((s, index) => (
                <div
                  key={`use-${s.console}`}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <div>
                    <div className="font-medium">
                      #{index + 1} {s.console}
                    </div>
                    <div className="text-xs text-[var(--muted)]">{s.minutes} minutes played</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{s.count} runs</div>
                    <div className="money text-xs text-[var(--muted)]">₹{s.revenue}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
