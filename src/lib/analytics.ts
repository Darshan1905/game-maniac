import type { Expense, FundEntry, SaleLine, Session } from '../types'
import { FOOD_MARGIN, saleLinesProfit, saleLinesTotal, sessionTotal } from '../types'
import { getSessionBounds } from './time'

function drinkLinesOf(session: Session): SaleLine[] {
  return session.drinkLines || []
}

function foodLinesOf(session: Session): SaleLine[] {
  return session.foodLines || []
}

function drinksRevenue(session: Session): number {
  const lines = drinkLinesOf(session)
  if (lines.length) return saleLinesTotal(lines)
  return session.drinks || 0
}

function foodRevenue(session: Session): number {
  const lines = foodLinesOf(session)
  if (lines.length) return saleLinesTotal(lines)
  return session.food || 0
}

function drinksProfit(session: Session): number {
  const lines = drinkLinesOf(session)
  if (lines.length) return saleLinesProfit(lines)
  return 0
}

function foodProfit(session: Session): number {
  const lines = foodLinesOf(session)
  if (lines.length) return saleLinesProfit(lines)
  return Math.round((session.food || 0) * FOOD_MARGIN * 100) / 100
}

export function playerPayments(sessions: Session[]) {
  const map = new Map<
    string,
    {
      amount: number
      play: number
      drinks: number
      food: number
      profit: number
      visits: number
      days: Set<string>
    }
  >()
  for (const session of sessions) {
    const key = session.name.trim() || 'Unknown'
    const prev = map.get(key) || {
      amount: 0,
      play: 0,
      drinks: 0,
      food: 0,
      profit: 0,
      visits: 0,
      days: new Set<string>(),
    }
    const play = session.price || 0
    const drinks = drinksRevenue(session)
    const food = foodRevenue(session)
    prev.days.add(session.date)
    map.set(key, {
      amount: prev.amount + sessionTotal(session),
      play: prev.play + play,
      drinks: prev.drinks + drinks,
      food: prev.food + food,
      profit: prev.profit + play + drinksProfit(session) + foodProfit(session),
      visits: prev.visits + 1,
      days: prev.days,
    })
  }
  return Array.from(map.entries())
    .map(([name, data]) => ({
      name,
      amount: data.amount,
      play: data.play,
      drinks: data.drinks,
      food: data.food,
      profit: data.profit,
      visits: data.visits,
      days: data.days.size,
    }))
    .sort((a, b) => b.amount - a.amount)
}

export function systemUsage(sessions: Session[]) {
  const map = new Map<string, { count: number; revenue: number; minutes: number }>()
  for (const session of sessions) {
    const key = session.console || 'Unknown'
    const prev = map.get(key) || { count: 0, revenue: 0, minutes: 0 }
    const bounds = getSessionBounds(session)
    let minutes = 0
    if (bounds?.end) {
      minutes = Math.max(0, Math.round((bounds.end.getTime() - bounds.start.getTime()) / 60000))
    }
    map.set(key, {
      count: prev.count + 1,
      // Play fee only so extras on the primary station don't skew system ranking
      revenue: prev.revenue + (session.price || 0),
      minutes: prev.minutes + minutes,
    })
  }
  return Array.from(map.entries())
    .map(([console, data]) => ({ console, ...data }))
    .sort((a, b) => b.revenue - a.revenue || b.count - a.count)
}

export function paymentMix(sessions: Session[]) {
  const paid = sessions.filter((s) => s.status === 'Paid')
  const cash = paid.reduce((sum, s) => {
    if (s.cashPaid != null || s.upiPaid != null) return sum + (s.cashPaid || 0)
    return s.paymentMode === 'Cash' ? sum + sessionTotal(s) : sum
  }, 0)
  const upi = paid.reduce((sum, s) => {
    if (s.cashPaid != null || s.upiPaid != null) return sum + (s.upiPaid || 0)
    return s.paymentMode === 'UPI' ? sum + sessionTotal(s) : sum
  }, 0)
  const card = paid
    .filter((s) => s.paymentMode === 'Card')
    .reduce((sum, s) => sum + sessionTotal(s), 0)
  const pending = sessions
    .filter((s) => s.status === 'Pending')
    .reduce((sum, s) => sum + (s.pending || sessionTotal(s)), 0)
  const credit = sessions
    .filter((s) => s.status === 'Credit')
    .reduce((sum, s) => sum + (s.credit || sessionTotal(s)), 0)

  return [
    { name: 'Cash', value: cash, fill: '#0f766e' },
    { name: 'UPI', value: upi, fill: '#1d4ed8' },
    { name: 'Card', value: card, fill: '#334155' },
    { name: 'Pending', value: pending, fill: '#b45309' },
    { name: 'Credit', value: credit, fill: '#7c3aed' },
  ].filter((item) => item.value > 0)
}

export function revenueByHour(sessions: Session[]) {
  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, '0')}:00`,
    revenue: 0,
    sessions: 0,
  }))

  for (const session of sessions) {
    const bounds = getSessionBounds(session)
    const hour = bounds ? bounds.start.getHours() : 0
    buckets[hour].revenue += sessionTotal(session)
    buckets[hour].sessions += 1
  }

  return buckets.filter((b) => b.sessions > 0)
}

export function dayProfitReport(sessions: Session[]) {
  let playRevenue = 0
  let drinksRevenueTotal = 0
  let foodRevenueTotal = 0
  let chipsRevenue = 0
  let drinksProfitTotal = 0
  let foodProfitTotal = 0

  for (const session of sessions) {
    playRevenue += session.price || 0
    drinksRevenueTotal += drinksRevenue(session)
    foodRevenueTotal += foodRevenue(session)
    chipsRevenue += session.chips || 0
    drinksProfitTotal += drinksProfit(session)
    foodProfitTotal += foodProfit(session)
  }

  const playProfit = playRevenue
  const totalRevenue = playRevenue + drinksRevenueTotal + foodRevenueTotal + chipsRevenue
  const totalProfit = playProfit + drinksProfitTotal + foodProfitTotal + chipsRevenue

  return {
    playRevenue,
    playProfit,
    drinksRevenue: drinksRevenueTotal,
    drinksProfit: Math.round(drinksProfitTotal * 100) / 100,
    foodRevenue: foodRevenueTotal,
    foodProfit: Math.round(foodProfitTotal * 100) / 100,
    chipsRevenue,
    totalRevenue,
    totalProfit: Math.round(totalProfit * 100) / 100,
    chart: [
      { name: 'Play', profit: playProfit, revenue: playRevenue, fill: '#0f766e' },
      { name: 'Drinks', profit: Math.round(drinksProfitTotal * 100) / 100, revenue: drinksRevenueTotal, fill: '#1d4ed8' },
      { name: 'Food', profit: Math.round(foodProfitTotal * 100) / 100, revenue: foodRevenueTotal, fill: '#b45309' },
      { name: 'Chips', profit: chipsRevenue, revenue: chipsRevenue, fill: '#64748b' },
    ].filter((row) => row.revenue > 0 || row.profit > 0),
  }
}

/** Month P&L: session margin − operating expenses. */
export function monthPnL(sessions: Session[], expenses: Expense[]) {
  const income = dayProfitReport(sessions)
  let expenseTotal = 0
  let expenseCash = 0
  let expenseUpi = 0
  const byCategory = new Map<string, number>()

  for (const expense of expenses) {
    const amount = expense.amount || 0
    expenseTotal += amount
    if (expense.paymentMode === 'UPI') expenseUpi += amount
    else expenseCash += amount
    const key = expense.category.trim() || 'Other'
    byCategory.set(key, (byCategory.get(key) || 0) + amount)
  }

  const grossProfit = income.totalProfit
  const netProfit = Math.round((grossProfit - expenseTotal) * 100) / 100

  return {
    ...income,
    expenseCount: expenses.length,
    expenseTotal: Math.round(expenseTotal * 100) / 100,
    expenseCash: Math.round(expenseCash * 100) / 100,
    expenseUpi: Math.round(expenseUpi * 100) / 100,
    grossProfit: Math.round(grossProfit * 100) / 100,
    netProfit,
    expenseByCategory: Array.from(byCategory.entries())
      .map(([name, amount]) => ({ name, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => b.amount - a.amount),
  }
}

function manualFundNet(entries: FundEntry[] | undefined) {
  return (entries || []).reduce((sum, e) => {
    const amount = e.amount || 0
    return e.kind === 'remove' ? sum - amount : sum + amount
  }, 0)
}

/** Fund pot: revenue in − expenses out ± manual fund entries. */
export function fundBalance(
  sessions: Session[],
  expenses: Expense[],
  fundEntries: FundEntry[] = [],
) {
  const revenue = dayProfitReport(sessions).totalRevenue
  const expenseTotal = expenses.reduce((sum, e) => sum + (e.amount || 0), 0)
  const manual = manualFundNet(fundEntries)
  const manualAdd = fundEntries
    .filter((e) => e.kind !== 'remove')
    .reduce((sum, e) => sum + (e.amount || 0), 0)
  const manualRemove = fundEntries
    .filter((e) => e.kind === 'remove')
    .reduce((sum, e) => sum + (e.amount || 0), 0)
  return {
    revenue: Math.round(revenue * 100) / 100,
    expenses: Math.round(expenseTotal * 100) / 100,
    manual: Math.round(manual * 100) / 100,
    manualAdd: Math.round(manualAdd * 100) / 100,
    manualRemove: Math.round(manualRemove * 100) / 100,
    balance: Math.round((revenue - expenseTotal + manual) * 100) / 100,
  }
}

/** Per-day revenue / expense / manual / net for a month (newest day first). */
export function dailyFundRows(
  sessions: Session[],
  expenses: Expense[],
  fundEntries: FundEntry[] = [],
) {
  const map = new Map<
    string,
    {
      date: string
      revenue: number
      expense: number
      manual: number
      sessions: number
      expenseCount: number
      manualCount: number
    }
  >()

  const ensure = (date: string) => {
    let row = map.get(date)
    if (!row) {
      row = {
        date,
        revenue: 0,
        expense: 0,
        manual: 0,
        sessions: 0,
        expenseCount: 0,
        manualCount: 0,
      }
      map.set(date, row)
    }
    return row
  }

  for (const session of sessions) {
    const row = ensure(session.date)
    row.revenue += sessionTotal(session)
    row.sessions += 1
  }
  for (const expense of expenses) {
    const row = ensure(expense.date)
    row.expense += expense.amount || 0
    row.expenseCount += 1
  }
  for (const entry of fundEntries) {
    const row = ensure(entry.date)
    const amount = entry.amount || 0
    row.manual += entry.kind === 'remove' ? -amount : amount
    row.manualCount += 1
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      revenue: Math.round(row.revenue * 100) / 100,
      expense: Math.round(row.expense * 100) / 100,
      manual: Math.round(row.manual * 100) / 100,
      net: Math.round((row.revenue - row.expense + row.manual) * 100) / 100,
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
}
