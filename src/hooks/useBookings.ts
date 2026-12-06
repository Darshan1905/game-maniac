import { useEffect, useState } from 'react'
import { uid } from '../lib/defaults'
import { removeBooking, saveBooking, subscribeBookings } from '../lib/storage'
import type { Booking, BookingInput } from '../types'
import { bookingConsoles, bookingStations } from '../types'

function normalizeBooking(raw: Booking): Booking {
  const stations = bookingStations(raw)
  const consoles = stations.map((s) => s.console).filter(Boolean)
  const kind = raw.kind === 'group' || consoles.length > 1 ? 'group' : 'solo'
  const first = stations[0]
  return {
    ...raw,
    phone: raw.phone || '',
    note: raw.note || '',
    friends: raw.friends || '',
    stations,
    consoles: consoles.length ? consoles : raw.console ? [raw.console] : [],
    console: consoles[0] || raw.console || '',
    startTime: first?.startTime || raw.startTime || '',
    endTime: first?.endTime || raw.endTime || '',
    kind,
  }
}

export function useBookings(date: string, refreshToken = 0) {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const unsub = subscribeBookings(date, (data) => {
      setBookings(data.map(normalizeBooking))
      setLoading(false)
    })
    return unsub
  }, [date, refreshToken])

  async function upsert(input: BookingInput, id?: string) {
    const now = Date.now()
    const existing = id ? bookings.find((b) => b.id === id) : undefined
    const stations = bookingStations(input).map((s) => ({
      ...s,
      id: s.id || uid(),
    }))
    const consoles = stations.map((s) => s.console).filter(Boolean)
    const kind = input.kind === 'group' || consoles.length > 1 ? 'group' : 'solo'
    const first = stations[0]
    const booking: Booking = normalizeBooking({
      ...input,
      phone: input.phone || '',
      note: input.note || '',
      friends: input.friends || '',
      stations,
      consoles: consoles.length ? consoles : bookingConsoles(input),
      console: consoles[0] || input.console || '',
      startTime: first?.startTime || input.startTime || '',
      endTime: first?.endTime || input.endTime || '',
      kind,
      id: id || uid(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    await saveBooking(booking)
    return booking
  }

  async function remove(id: string) {
    await removeBooking(id)
  }

  return { bookings, loading, upsert, remove }
}
