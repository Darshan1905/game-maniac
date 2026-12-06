import { BUSINESS_DAY_START_HOUR } from './businessDay'
import type { Session } from '../types'

export type StationState = 'free' | 'occupied' | 'ending' | 'overdue' | 'paused'

export interface StationStatus {
  console: string
  state: StationState
  session: Session | null
  remainingMs: number | null
  elapsedMs: number | null
  endsAtLabel: string | null
}

/** Parse "HH:mm" (or "H:mm") into minutes from midnight. */
export function parseTimeToMinutes(value: string): number | null {
  if (!value) return null
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (h > 23 || m > 59) return null
  return h * 60 + m
}

/**
 * Map clock minutes onto a café business day (6 AM → next 6 AM).
 * Times 00:00–05:59 land on the calendar morning after `dateKey`.
 */
export function minutesToDate(dateKey: string, minutes: number): Date {
  const [y, mo, d] = dateKey.split('-').map(Number)
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  const dayOffset = hours < BUSINESS_DAY_START_HOUR ? 1 : 0
  return new Date(y, mo - 1, d + dayOffset, hours, mins, 0, 0)
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

/** Display stored "HH:mm" as 12-hour time, e.g. "2:30 PM". */
export function formatTime12(value: string): string {
  const mins = parseTimeToMinutes(value)
  if (mins == null) return value || '--'
  let h = Math.floor(mins / 60)
  const m = mins % 60
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12
  if (h === 0) h = 12
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatOverdue(ms: number): string {
  return `+${formatCountdown(ms)}`
}

export function addMinutesToTime(time: string, minutesToAdd: number): string {
  const base = parseTimeToMinutes(time)
  if (base == null) return ''
  const next = (base + minutesToAdd + 24 * 60) % (24 * 60)
  const h = Math.floor(next / 60)
  const m = next % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function nowTimeValue(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export type RunState = 'upcoming' | 'running' | 'paused' | 'completed' | 'unknown'

export interface LiveTimerInfo {
  runState: RunState
  label: string
  value: string
  /** Elapsed play time from start (excludes paused time). */
  playedMs: number
  playedLabel: string
  playedHours: number
}

export function isSessionPaused(session: Session): boolean {
  return Boolean(session.pausedAt)
}

/** Pause ms still running right now (0 if not paused). */
export function currentPauseMs(session: Session, now: Date): number {
  if (!session.pausedAt) return 0
  return Math.max(0, now.getTime() - session.pausedAt)
}

export function totalPausedMs(session: Session, now: Date): number {
  return (session.pausedMs || 0) + currentPauseMs(session, now)
}

/** Human play duration for billing, e.g. "2h 05m" + 2.08 hours. */
export function formatPlayed(ms: number): { label: string; hours: number } {
  const totalMin = Math.max(0, Math.floor(ms / 60000))
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  const hours = Math.round((ms / 3600000) * 100) / 100
  const label = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
  return { label, hours }
}

export function playedMsForSession(session: Session, now: Date): number | null {
  const bounds = getSessionBounds(session)
  if (!bounds) return null
  const { start, end } = bounds
  if (now.getTime() < start.getTime()) return 0
  // While paused, freeze played at pause start
  const clock = session.pausedAt ? new Date(session.pausedAt) : now
  const until =
    end && end.getTime() <= clock.getTime()
      ? end
      : clock.getTime() < start.getTime()
        ? start
        : clock
  const raw = Math.max(0, until.getTime() - start.getTime())
  return Math.max(0, raw - (session.pausedMs || 0))
}

export function getSessionBounds(session: Session): { start: Date; end: Date | null } | null {
  const startMin = parseTimeToMinutes(session.startTime)
  if (startMin == null) return null
  const start = minutesToDate(session.date, startMin)
  const endMin = parseTimeToMinutes(session.endTime)
  if (endMin == null) return { start, end: null }
  let end = minutesToDate(session.date, endMin)
  // Only roll to next day when end clock is earlier than start (true overnight).
  // Equal times mean session already ended / zero-length.
  if (end.getTime() < start.getTime()) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
  }
  return { start, end }
}

export function remainingMsForSession(session: Session, now: Date): number | null {
  const bounds = getSessionBounds(session)
  if (!bounds?.end) return null
  if (now.getTime() < bounds.start.getTime()) return null
  // Freeze remaining while paused (resume will extend endTime)
  const clock = session.pausedAt || now.getTime()
  return bounds.end.getTime() - clock
}

export function getLiveTimer(session: Session, now: Date): LiveTimerInfo | null {
  const bounds = getSessionBounds(session)
  if (!bounds) return null
  const { start, end } = bounds

  if (now.getTime() < start.getTime()) {
    return {
      runState: 'upcoming',
      label: 'Starts in',
      value: formatCountdown(start.getTime() - now.getTime()),
      playedMs: 0,
      playedLabel: '0m',
      playedHours: 0,
    }
  }

  if (isSessionPaused(session)) {
    const playedMs = playedMsForSession(session, now) || 0
    const played = formatPlayed(playedMs)
    const left = remainingMsForSession(session, now)
    return {
      runState: 'paused',
      label: 'Paused',
      value: left != null && left > 0 ? `${formatCountdown(left)} left` : played.label,
      playedMs,
      playedLabel: played.label,
      playedHours: played.hours,
    }
  }

  if (!end) {
    const playedMs = playedMsForSession(session, now) || 0
    const played = formatPlayed(playedMs)
    return {
      runState: 'running',
      label: 'Played',
      value: formatCountdown(playedMs),
      playedMs,
      playedLabel: played.label,
      playedHours: played.hours,
    }
  }

  const left = end.getTime() - now.getTime()
  if (left > 0) {
    const playedMs = playedMsForSession(session, now) || 0
    const played = formatPlayed(playedMs)
    return {
      runState: 'running',
      label: left <= 5 * 60 * 1000 ? 'Ending soon' : 'Time left',
      value: formatCountdown(left),
      playedMs,
      playedLabel: played.label,
      playedHours: played.hours,
    }
  }

  const playedMs = playedMsForSession(session, now) || Math.max(0, end.getTime() - start.getTime())
  const played = formatPlayed(playedMs)
  return {
    runState: 'completed',
    label: 'Played',
    value: played.label,
    playedMs,
    playedLabel: played.label,
    playedHours: played.hours,
  }
}

export function getGroupRunState(sessions: Session[], now: Date): RunState {
  const states = sessions.map((s) => getLiveTimer(s, now)?.runState || 'unknown')
  if (states.some((s) => s === 'paused')) return 'paused'
  if (states.some((s) => s === 'running')) return 'running'
  if (states.length > 0 && states.every((s) => s === 'completed')) return 'completed'
  if (states.some((s) => s === 'upcoming')) return 'upcoming'
  return 'unknown'
}

/** Lower rank = show higher in list. */
export function runStateSortRank(state: RunState): number {
  if (state === 'running') return 0
  if (state === 'paused') return 1
  if (state === 'upcoming') return 2
  if (state === 'unknown') return 3
  return 4 // completed
}

/** Least time left first for running; completed sinks to bottom. */
export function sortKeyForSession(session: Session, now: Date): { rank: number; remaining: number; createdAt: number } {
  const timer = getLiveTimer(session, now)
  const state = timer?.runState || 'unknown'
  const left = remainingMsForSession(session, now)
  let remaining = Number.POSITIVE_INFINITY
  if (state === 'running' || state === 'paused') {
    remaining = left == null ? Number.POSITIVE_INFINITY - 1 : Math.max(0, left)
  } else if (state === 'upcoming') {
    const bounds = getSessionBounds(session)
    remaining = bounds ? Math.max(0, bounds.start.getTime() - now.getTime()) : Number.POSITIVE_INFINITY
  } else if (state === 'completed') {
    remaining = Number.POSITIVE_INFINITY
  }
  return { rank: runStateSortRank(state), remaining, createdAt: session.createdAt }
}

export function sortKeyForGroup(sessions: Session[], now: Date, createdAt: number): { rank: number; remaining: number; createdAt: number } {
  const state = getGroupRunState(sessions, now)
  const runningLeft = sessions
    .map((s) => remainingMsForSession(s, now))
    .filter((v): v is number => v != null && v > 0)
  const remaining =
    state === 'running'
      ? runningLeft.length
        ? Math.min(...runningLeft)
        : Number.POSITIVE_INFINITY - 1
      : state === 'upcoming'
        ? Math.min(
            ...sessions.map((s) => {
              const bounds = getSessionBounds(s)
              return bounds ? Math.max(0, bounds.start.getTime() - now.getTime()) : Number.POSITIVE_INFINITY
            }),
          )
        : Number.POSITIVE_INFINITY
  return { rank: runStateSortRank(state), remaining, createdAt }
}

export function compareSortKeys(
  a: { rank: number; remaining: number; createdAt: number },
  b: { rank: number; remaining: number; createdAt: number },
): number {
  if (a.rank !== b.rank) return a.rank - b.rank
  if (a.remaining !== b.remaining) return a.remaining - b.remaining
  return a.createdAt - b.createdAt
}

function isActiveSession(session: Session, now: Date, dateKey: string): boolean {
  if (session.date !== dateKey) return false
  // Staff must tap End to free the system (even after clock hits end)
  if (session.released) return false
  const startMin = parseTimeToMinutes(session.startTime)
  if (startMin == null) return false

  const start = minutesToDate(dateKey, startMin)
  if (now.getTime() < start.getTime()) return false

  const endMin = parseTimeToMinutes(session.endTime)
  if (endMin == null) {
    // Open timer — occupies until End
    return true
  }

  let end = minutesToDate(dateKey, endMin)
  if (end.getTime() < start.getTime()) {
    end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
  }

  if (now.getTime() < end.getTime()) return true

  // Past scheduled end: keep until End; don't resurrect settled legacy rows
  if (session.status === 'Paid' || session.status === 'Credit') return false
  return true
}

export function getStationStatuses(
  consoles: string[],
  sessions: Session[],
  now: Date,
  dateKey: string,
): StationStatus[] {
  return consoles.map((consoleName) => {
    const forConsole = sessions.filter((s) => s.console === consoleName)
    const active = forConsole.find((s) => isActiveSession(s, now, dateKey)) || null

    if (!active) {
      return {
        console: consoleName,
        state: 'free' as const,
        session: null,
        remainingMs: null,
        elapsedMs: null,
        endsAtLabel: null,
      }
    }

    const startMin = parseTimeToMinutes(active.startTime)!
    const start = minutesToDate(dateKey, startMin)
    const endMin = parseTimeToMinutes(active.endTime)
    const elapsedMs = playedMsForSession(active, now) ?? Math.max(0, now.getTime() - start.getTime())

    if (isSessionPaused(active)) {
      return {
        console: consoleName,
        state: 'paused' as const,
        session: active,
        remainingMs: remainingMsForSession(active, now),
        elapsedMs,
        endsAtLabel: active.endTime || null,
      }
    }

    if (endMin == null) {
      return {
        console: consoleName,
        state: 'occupied' as const,
        session: active,
        remainingMs: null,
        elapsedMs,
        endsAtLabel: null,
      }
    }

    let end = minutesToDate(dateKey, endMin)
    if (end.getTime() < start.getTime()) {
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000)
    }

    const remainingMs = end.getTime() - now.getTime()
    const endsAtLabel = active.endTime

    if (remainingMs <= 0) {
      return {
        console: consoleName,
        state: 'overdue' as const,
        session: active,
        remainingMs: 0,
        elapsedMs,
        endsAtLabel,
      }
    }

    if (remainingMs <= 5 * 60 * 1000) {
      return {
        console: consoleName,
        state: 'ending' as const,
        session: active,
        remainingMs,
        elapsedMs,
        endsAtLabel,
      }
    }

    return {
      console: consoleName,
      state: 'occupied' as const,
      session: active,
      remainingMs,
      elapsedMs,
      endsAtLabel,
    }
  })
}
