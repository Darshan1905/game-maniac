import { parseTimeToMinutes } from '../lib/time'

function toParts(value: string): { hour12: number; minute: number; ampm: 'AM' | 'PM' } {
  const mins = parseTimeToMinutes(value)
  if (mins == null) {
    const now = new Date()
    const h24 = now.getHours()
    return {
      hour12: h24 % 12 === 0 ? 12 : h24 % 12,
      minute: now.getMinutes(),
      ampm: h24 >= 12 ? 'PM' : 'AM',
    }
  }
  const h24 = Math.floor(mins / 60)
  return {
    hour12: h24 % 12 === 0 ? 12 : h24 % 12,
    minute: mins % 60,
    ampm: h24 >= 12 ? 'PM' : 'AM',
  }
}

function toValue(hour12: number, minute: number, ampm: 'AM' | 'PM'): string {
  let h24 = hour12 % 12
  if (ampm === 'PM') h24 += 12
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function Time12Input({
  id,
  value,
  onChange,
}: {
  id?: string
  value: string
  onChange: (hhmm: string) => void
}) {
  const parts = toParts(value)

  return (
    <div className="grid grid-cols-[1fr_1fr_auto] gap-2" id={id}>
      <select
        className="field"
        aria-label="Hour"
        value={parts.hour12}
        onChange={(e) => onChange(toValue(Number(e.target.value), parts.minute, parts.ampm))}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <select
        className="field"
        aria-label="Minute"
        value={parts.minute}
        onChange={(e) => onChange(toValue(parts.hour12, Number(e.target.value), parts.ampm))}
      >
        {Array.from({ length: 60 }, (_, i) => i).map((m) => (
          <option key={m} value={m}>
            {String(m).padStart(2, '0')}
          </option>
        ))}
      </select>
      <select
        className="field min-w-[4.5rem]"
        aria-label="AM/PM"
        value={parts.ampm}
        onChange={(e) => onChange(toValue(parts.hour12, parts.minute, e.target.value as 'AM' | 'PM'))}
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  )
}
