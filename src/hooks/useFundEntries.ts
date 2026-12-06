import { useEffect, useMemo, useState } from 'react'
import { uid } from '../lib/defaults'
import { removeFundEntry, saveFundEntry, subscribeFundEntries } from '../lib/storage'
import type { FundEntry, FundEntryInput } from '../types'

export function useFundEntries() {
  const [entries, setEntries] = useState<FundEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = subscribeFundEntries(
      (data) => {
        setEntries(data)
        setLoading(false)
      },
      () => setLoading(false),
    )
    return unsub
  }, [])

  const manualNet = useMemo(
    () =>
      entries.reduce((sum, e) => {
        const amount = e.amount || 0
        return e.kind === 'remove' ? sum - amount : sum + amount
      }, 0),
    [entries],
  )

  function forMonth(monthKey: string) {
    return entries.filter((e) => e.date.startsWith(monthKey))
  }

  async function upsert(input: FundEntryInput, id?: string) {
    const now = Date.now()
    const existing = id ? entries.find((e) => e.id === id) : undefined
    const entry: FundEntry = {
      ...input,
      title: input.title.trim(),
      note: (input.note || '').trim(),
      amount: Math.max(0, Number(input.amount) || 0),
      kind: input.kind === 'remove' ? 'remove' : 'add',
      id: id || uid(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    }
    await saveFundEntry(entry)
    return entry
  }

  async function remove(id: string) {
    await removeFundEntry(id)
  }

  return { entries, loading, manualNet, forMonth, upsert, remove }
}
