import { useEffect, useState } from 'react'

/** Live clock that ticks every second. */
export function useNow(enabled = true): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!enabled) return
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [enabled])

  return now
}
