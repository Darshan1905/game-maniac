import { addDays, format, parseISO } from 'date-fns'

/** Café day rolls at 6:00 AM (not midnight). */
export const BUSINESS_DAY_START_HOUR = 6

/**
 * Business-day key (yyyy-MM-dd) for a clock moment.
 * 12:00 AM–5:59 AM counts as the previous calendar date's café day.
 */
export function businessDayKey(at: Date = new Date()): string {
  const d = new Date(at.getTime())
  if (d.getHours() < BUSINESS_DAY_START_HOUR) {
    d.setDate(d.getDate() - 1)
  }
  return format(d, 'yyyy-MM-dd')
}

/** Alias used across the app for “today” = current café day. */
export function todayKey(at: Date = new Date()): string {
  return businessDayKey(at)
}

export function isLiveBusinessDay(dateKey: string, at: Date = new Date()): boolean {
  return dateKey === businessDayKey(at)
}

export function shiftBusinessDay(dateKey: string, deltaDays: number): string {
  return format(addDays(parseISO(dateKey), deltaDays), 'yyyy-MM-dd')
}

/** Inclusive start / exclusive end of the café day as Date objects. */
export function businessDayBounds(dateKey: string): { start: Date; end: Date } {
  const start = parseISO(`${dateKey}T00:00:00`)
  start.setHours(BUSINESS_DAY_START_HOUR, 0, 0, 0)
  const end = addDays(start, 1)
  return { start, end }
}

export function businessDayRangeLabel(dateKey: string): string {
  const { start, end } = businessDayBounds(dateKey)
  return `${format(start, 'dd MMM')} 6 AM → ${format(end, 'dd MMM')} 6 AM`
}
