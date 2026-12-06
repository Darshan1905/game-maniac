import { CalendarClock, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { formatTime12 } from '../lib/time'
import type { Booking } from '../types'
import { bookingStations } from '../types'

export function BookingsPanel({
  bookings,
  loading,
  onAdd,
  onEdit,
  onDelete,
}: {
  bookings: Booking[]
  loading: boolean
  onAdd: () => void
  onEdit: (booking: Booking) => void
  onDelete: (booking: Booking) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Bookings</h2>
          <p className="text-sm text-[var(--muted)]">
            Solo or group — each system can have its own time
          </p>
        </div>
        <button type="button" className="btn btn-primary px-3 py-2 text-sm" onClick={onAdd}>
          <Plus size={16} /> Book
        </button>
      </div>

      {loading && <p className="text-sm text-[var(--muted)]">Loading…</p>}

      {!loading && bookings.length === 0 && (
        <div className="surface rise px-4 py-10 text-center">
          <CalendarClock className="mx-auto text-[var(--accent)]" size={28} />
          <p className="mt-3 text-lg font-semibold">No bookings yet</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Tap Book for solo or group reservation
          </p>
        </div>
      )}

      {bookings.map((booking) => {
        const stations = bookingStations(booking)
        const isGroup = booking.kind === 'group' || stations.length > 1
        return (
          <article key={booking.id} className="surface rise p-3.5">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{booking.name}</h3>
                  <span className="chip bg-violet-100 text-violet-800">Booked</span>
                  {isGroup ? (
                    <span className="chip bg-sky-100 text-sky-800">
                      <Users size={12} /> Group · {stations.length}
                    </span>
                  ) : (
                    <span className="chip bg-[var(--bg-soft)] text-[var(--ink)]">Solo</span>
                  )}
                </div>
                <ul className="mt-2 space-y-1">
                  {stations.map((station) => (
                    <li
                      key={station.id}
                      className="text-sm text-[var(--muted)]"
                    >
                      <span className="font-medium text-[var(--ink)]">{station.console}</span>
                      {' · '}
                      {formatTime12(station.startTime)} – {formatTime12(station.endTime)}
                    </li>
                  ))}
                </ul>
                {booking.friends ? (
                  <p className="mt-1 text-sm text-[var(--muted)]">Friends: {booking.friends}</p>
                ) : null}
                {booking.phone ? (
                  <p className="mt-1 text-sm text-[var(--muted)]">{booking.phone}</p>
                ) : null}
                {booking.note ? (
                  <p className="mt-1 text-sm text-[var(--muted)]">{booking.note}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="btn btn-ghost p-2"
                  onClick={() => onEdit(booking)}
                  aria-label="Edit booking"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger p-2"
                  onClick={() => onDelete(booking)}
                  aria-label="Delete booking"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
