import type { Booking, Session } from '../types'
import { bookingStations } from '../types'
import { formatTime12, parseTimeToMinutes } from './time'

export interface TimeBlock {
  id: string
  kind: 'booking' | 'session'
  name: string
  console: string
  date: string
  startTime: string
  endTime: string
}

export function rangesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a0 = parseTimeToMinutes(startA)
  const a1 = parseTimeToMinutes(endA)
  const b0 = parseTimeToMinutes(startB)
  const b1 = parseTimeToMinutes(endB)
  if (a0 == null || a1 == null || b0 == null || b1 == null) return false
  // Treat overnight by normalizing end after start
  const endAMin = a1 <= a0 ? a1 + 24 * 60 : a1
  const endBMin = b1 <= b0 ? b1 + 24 * 60 : b1
  return a0 < endBMin && b0 < endAMin
}

export function toBookingBlocks(bookings: Booking[]): TimeBlock[] {
  const blocks: TimeBlock[] = []
  for (const b of bookings) {
    for (const station of bookingStations(b)) {
      if (!station.startTime) continue
      blocks.push({
        id: b.id,
        kind: 'booking',
        name: b.name,
        console: station.console,
        date: b.date,
        startTime: station.startTime,
        endTime: station.endTime || '23:59',
      })
    }
  }
  return blocks
}

/** Open timers (no end) block the console for the rest of the day. */
const OPEN_END = '23:59'

export function toSessionBlocks(sessions: Session[]): TimeBlock[] {
  return sessions
    .filter((s) => s.startTime)
    .map((s) => ({
      id: s.id,
      kind: 'session',
      name: s.name,
      console: s.console,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime || OPEN_END,
    }))
}

export function findConflicts(params: {
  console: string
  date: string
  startTime: string
  endTime: string
  bookings: Booking[]
  sessions: Session[]
  ignoreBookingId?: string | null
  ignoreSessionIds?: string[]
}): TimeBlock[] {
  const ignoreSessions = new Set(params.ignoreSessionIds || [])
  const rangeEnd = params.endTime || OPEN_END
  const blocks = [
    ...toBookingBlocks(params.bookings).filter((b) => b.id !== params.ignoreBookingId),
    ...toSessionBlocks(params.sessions).filter((s) => !ignoreSessions.has(s.id)),
  ]

  return blocks.filter(
    (block) =>
      block.console === params.console &&
      block.date === params.date &&
      rangesOverlap(params.startTime, rangeEnd, block.startTime, block.endTime),
  )
}

export function conflictMessage(conflicts: TimeBlock[]): string {
  return conflicts
    .map((c) => {
      const kind = c.kind === 'booking' ? 'booking' : 'session'
      const endLabel = c.endTime === OPEN_END ? 'open' : formatTime12(c.endTime)
      return `${c.console} is already assigned to ${c.name} (${kind}) from ${formatTime12(c.startTime)} to ${endLabel}`
    })
    .join('\n')
}

export function namesMatch(a: string, b: string): boolean {
  return a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Same-name bookings can be cleared silently; other conflicts need override. */
export function partitionConflicts(conflicts: TimeBlock[], customerName: string) {
  const sameNameBookings: TimeBlock[] = []
  const needsOverride: TimeBlock[] = []
  for (const c of conflicts) {
    if (c.kind === 'booking' && namesMatch(c.name, customerName)) {
      sameNameBookings.push(c)
    } else {
      needsOverride.push(c)
    }
  }
  return { sameNameBookings, needsOverride }
}
