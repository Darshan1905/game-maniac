import { useEffect, useState } from 'react'
import { DEFAULT_SETTINGS } from '../lib/defaults'
import { saveSettings, subscribeSettings } from '../lib/storage'
import type { AppSettings } from '../types'

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeSettings((data) => {
      setSettings(data)
      setLoading(false)
    })
    return unsub
  }, [])

  async function update(next: AppSettings) {
    setSettings(next)
    await saveSettings(next)
  }

  return { settings, loading, update }
}
