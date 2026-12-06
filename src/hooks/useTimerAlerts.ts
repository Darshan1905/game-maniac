import { useEffect, useRef, useState } from 'react'
import {
  playFiveBeeps,
  requestNotifyPermission,
  showBrowserNotification,
  unlockAudio,
  type AlertEvent,
} from '../lib/alerts'
import { formatCountdown, formatTime12, remainingMsForSession } from '../lib/time'
import type { Session } from '../types'

const WARN_MS = 5 * 60 * 1000

export function useTimerAlerts(sessions: Session[], now: Date, enabled: boolean) {
  const [toast, setToast] = useState<AlertEvent | null>(null)
  const firedRef = useRef<Set<string>>(new Set())
  const primedRef = useRef(false)

  useEffect(() => {
    if (!enabled || primedRef.current) return
    primedRef.current = true
    void requestNotifyPermission()
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return

    for (const session of sessions) {
      const left = remainingMsForSession(session, now)
      if (left == null) continue

      const warnKey = `${session.id}:warn`
      const doneKey = `${session.id}:done`

      if (left > 0 && left <= WARN_MS && !firedRef.current.has(warnKey)) {
        firedRef.current.add(warnKey)
        const title = '5 minutes left'
        const body = `${session.console} · ${session.name} ends at ${formatTime12(session.endTime)} (${formatCountdown(left)} left)`
        const event: AlertEvent = { id: warnKey, kind: 'warning', title, body, at: Date.now() }
        setToast(event)
        showBrowserNotification(title, body)
        void playFiveBeeps()
      }

      if (left <= 0 && left > -30 * 1000 && !firedRef.current.has(doneKey)) {
        firedRef.current.add(doneKey)
        const title = 'Time completed'
        const body = `${session.console} · ${session.name} session is finished`
        const event: AlertEvent = { id: doneKey, kind: 'complete', title, body, at: Date.now() }
        setToast(event)
        showBrowserNotification(title, body)
        void playFiveBeeps()
      }
    }
  }, [sessions, now, enabled])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 7000)
    return () => window.clearTimeout(id)
  }, [toast])

  function dismissToast() {
    setToast(null)
  }

  return { toast, dismissToast }
}
