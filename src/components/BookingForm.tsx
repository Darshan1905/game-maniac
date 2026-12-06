import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Trash2, Users, X } from 'lucide-react'
import { useCustomers } from '../hooks/useCustomers'
import { uid } from '../lib/defaults'
import { findConflicts, partitionConflicts, type TimeBlock } from '../lib/conflicts'
import { addMinutesToTime, nowTimeValue } from '../lib/time'
import type {
  AppSettings,
  Booking,
  BookingInput,
  BookingKind,
  BookingStation,
  Session,
} from '../types'
import { bookingStations } from '../types'
import { ConflictDialog } from './ConflictDialog'
import { CustomerNameInput } from './CustomerNameInput'
import { Time12Input } from './Time12Input'

const DURATION_PRESETS = [
  { label: '30m', minutes: 30 },
  { label: '1h', minutes: 60 },
  { label: '1.5h', minutes: 90 },
  { label: '2h', minutes: 120 },
  { label: '3h', minutes: 180 },
] as const

function matchesPreset(startTime: string, endTime: string, minutes: number) {
  if (!startTime || !endTime) return false
  return addMinutesToTime(startTime, minutes) === endTime
}

function emptyStation(consoleName: string): BookingStation {
  const start = nowTimeValue()
  return {
    id: uid(),
    console: consoleName,
    startTime: start,
    endTime: addMinutesToTime(start, 60),
  }
}

export function BookingForm({
  date,
  settings,
  bookings,
  sessions,
  initial,
  onClose,
  onSave,
  onRemoveBookings,
}: {
  date: string
  settings: AppSettings
  bookings: Booking[]
  sessions: Session[]
  initial?: Booking | null
  onClose: () => void
  onSave: (input: BookingInput, id?: string) => Promise<void>
  onRemoveBookings?: (ids: string[]) => Promise<void>
}) {
  const { customers } = useCustomers()
  const initialStations = initial
    ? bookingStations(initial).map((s) => ({ ...s, id: s.id || uid() }))
    : [emptyStation(settings.consoles[0])]
  const [kind, setKind] = useState<BookingKind>(
    initial?.kind === 'group' || initialStations.length > 1 ? 'group' : 'solo',
  )
  const [name, setName] = useState(initial?.name || '')
  const [friends, setFriends] = useState(initial?.friends || '')
  const [phone, setPhone] = useState(initial?.phone || '')
  const [stations, setStations] = useState<BookingStation[]>(
    initialStations.length ? initialStations : [emptyStation(settings.consoles[0])],
  )
  const [note, setNote] = useState(initial?.note || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<TimeBlock[] | null>(null)
  const [bookingsToClear, setBookingsToClear] = useState<string[]>([])

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  function switchKind(next: BookingKind) {
    setKind(next)
    setError(null)
    if (next === 'solo') {
      setStations((prev) => [prev[0] || emptyStation(settings.consoles[0])])
      setFriends('')
    } else if (stations.length < 2) {
      const first = stations[0] || emptyStation(settings.consoles[0])
      const secondConsole =
        settings.consoles.find((c) => c !== first.console) || settings.consoles[0]
      const second = emptyStation(secondConsole)
      second.startTime = first.startTime
      second.endTime = first.endTime
      setStations([first, second])
    }
  }

  function updateStation(id: string, patch: Partial<BookingStation>) {
    setStations((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function applyDuration(id: string, minutes: number) {
    setStations((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s
        const start = s.startTime || nowTimeValue()
        return {
          ...s,
          startTime: start,
          endTime: addMinutesToTime(start, minutes),
        }
      }),
    )
  }

  function addStation() {
    const last = stations[stations.length - 1]
    const used = new Set(stations.map((s) => s.console))
    const nextConsole =
      settings.consoles.find((c) => !used.has(c)) ||
      last?.console ||
      settings.consoles[0]
    const next = emptyStation(nextConsole)
    if (last) {
      next.startTime = last.startTime
      next.endTime = last.endTime
    }
    setStations((prev) => [...prev, next])
  }

  function removeStation(id: string) {
    setStations((prev) => {
      const min = kind === 'group' ? 2 : 1
      if (prev.length <= min) return prev
      return prev.filter((s) => s.id !== id)
    })
  }

  async function commit(extraClearIds: string[] = []) {
    setSaving(true)
    setError(null)
    try {
      const list = stations
        .map((s) => ({
          ...s,
          console: s.console.trim(),
          startTime: s.startTime,
          endTime: s.endTime,
        }))
        .filter((s) => s.console)
      const clearIds = Array.from(new Set([...bookingsToClear, ...extraClearIds]))
      if (clearIds.length && onRemoveBookings) {
        await onRemoveBookings(clearIds)
      }
      const first = list[0]
      await onSave(
        {
          date,
          name: name.trim(),
          phone: phone.trim(),
          friends: kind === 'group' ? friends.trim() : '',
          kind,
          stations: list,
          console: first?.console || settings.consoles[0],
          consoles: list.map((s) => s.console),
          startTime: first?.startTime || '',
          endTime: first?.endTime || '',
          note: note.trim(),
        },
        initial?.id,
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save booking')
    } finally {
      setSaving(false)
      setConflicts(null)
      setBookingsToClear([])
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    const list = stations.filter((s) => s.console.trim())
    if (list.length === 0) {
      setError('Add at least one system')
      return
    }
    if (kind === 'group' && list.length < 2) {
      setError('Group booking needs at least 2 systems')
      return
    }
    for (const station of list) {
      if (!station.startTime || !station.endTime) {
        setError('Each system needs start and end time')
        return
      }
    }

    const found: TimeBlock[] = []
    for (const station of list) {
      found.push(
        ...findConflicts({
          console: station.console,
          date,
          startTime: station.startTime,
          endTime: station.endTime,
          bookings,
          sessions,
          ignoreBookingId: initial?.id,
        }),
      )
    }
    const unique = Array.from(
      new Map(found.map((c) => [`${c.kind}-${c.id}-${c.console}-${c.startTime}`, c])).values(),
    )
    const { sameNameBookings, needsOverride } = partitionConflicts(unique, name)
    const sameIds = sameNameBookings.map((c) => c.id)
    if (needsOverride.length) {
      setBookingsToClear(sameIds)
      setConflicts(needsOverride)
      return
    }
    await commit(sameIds)
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
        <form
          onSubmit={submit}
          className="flex max-h-[min(94svh,100dvh)] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] sm:rounded-2xl sm:pb-0"
        >
          <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3 sm:px-5">
            <div>
              <h2 className="text-lg font-semibold">{initial ? 'Edit booking' : 'New booking'}</h2>
              <p className="text-sm text-[var(--muted)]">
                Solo or group — each system can have its own time
              </p>
            </div>
            <button type="button" className="btn btn-ghost p-2" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>

          <div className="space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-soft)] p-1">
              <button
                type="button"
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  kind === 'solo' ? 'bg-white shadow-sm' : 'text-[var(--muted)]'
                }`}
                onClick={() => switchKind('solo')}
              >
                Solo
              </button>
              <button
                type="button"
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  kind === 'group' ? 'bg-white shadow-sm' : 'text-[var(--muted)]'
                }`}
                onClick={() => switchKind('group')}
              >
                <span className="inline-flex items-center justify-center gap-1">
                  <Users size={14} /> Group
                </span>
              </button>
            </div>

            <CustomerNameInput
              id="b-name"
              label={kind === 'group' ? 'Group / customer name' : 'Customer name'}
              value={name}
              onChange={setName}
              customers={customers}
              placeholder="Type name — suggestions appear"
              autoFocus
              required
            />

            {kind === 'group' && (
              <div>
                <label className="field-label" htmlFor="b-friends">
                  Friends (optional)
                </label>
                <input
                  id="b-friends"
                  className="field"
                  value={friends}
                  onChange={(e) => setFriends(e.target.value)}
                  placeholder="If coming with friends"
                />
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="b-phone">
                Phone (optional)
              </label>
              <input
                id="b-phone"
                className="field"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile number"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="field-label mb-0">
                  {kind === 'group' ? `Systems (${stations.length})` : 'System'}
                </div>
                {kind === 'group' && (
                  <button
                    type="button"
                    className="btn btn-ghost px-3 py-1.5 text-sm"
                    onClick={addStation}
                  >
                    <Plus size={14} /> Add system
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {stations.map((station, index) => (
                  <div
                    key={station.id}
                    className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-semibold">
                        {kind === 'group' ? `System ${index + 1}` : 'Reservation'}
                      </div>
                      {kind === 'group' && stations.length > 2 && (
                        <button
                          type="button"
                          className="btn btn-danger p-1.5"
                          onClick={() => removeStation(station.id)}
                          aria-label="Remove system"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2">
                        <label className="field-label">Console</label>
                        <select
                          className="field"
                          value={station.console}
                          onChange={(e) => updateStation(station.id, { console: e.target.value })}
                        >
                          {settings.consoles.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <label className="field-label">Start (12-hour)</label>
                        <Time12Input
                          value={station.startTime}
                          onChange={(startTime) => updateStation(station.id, { startTime })}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="field-label">End (12-hour)</label>
                        <Time12Input
                          value={station.endTime}
                          onChange={(endTime) => updateStation(station.id, { endTime })}
                        />
                      </div>
                      <div className="col-span-2">
                        <div className="field-label">Duration for this system</div>
                        <div className="flex flex-wrap gap-2">
                          {DURATION_PRESETS.map((preset) => {
                            const selected = matchesPreset(
                              station.startTime,
                              station.endTime,
                              preset.minutes,
                            )
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                className={`btn px-3 py-1.5 text-sm ${
                                  selected
                                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                                    : 'btn-ghost'
                                }`}
                                onClick={() => applyDuration(station.id, preset.minutes)}
                              >
                                {preset.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="b-note">
                Note
              </label>
              <input
                id="b-note"
                className="field"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional"
              />
            </div>
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          </div>

          <div className="flex gap-2 border-t border-[var(--line)] p-4 sm:px-5">
            <button type="button" className="btn btn-ghost flex-1" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary flex-1" disabled={saving}>
              {saving ? 'Saving…' : kind === 'group' ? 'Save group booking' : 'Save booking'}
            </button>
          </div>
        </form>
      </div>

      {conflicts && (
        <ConflictDialog
          conflicts={conflicts}
          onCancel={() => {
            setConflicts(null)
            setBookingsToClear([])
          }}
          onOverride={() => {
            void commit()
          }}
        />
      )}
    </>
  )
}
