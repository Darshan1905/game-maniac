import type { Customer, Session } from '../types'

export function customerNameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** Real customer names only — reject empty, "-", "---", punctuation-only, etc. */
export function isValidCustomerName(name: string): boolean {
  const trimmed = name.trim()
  if (!trimmed) return false
  return /[a-z0-9]/i.test(trimmed)
}

export function customerIdFromName(name: string): string {
  if (!isValidCustomerName(name)) return ''
  const key = customerNameKey(name)
  const slug = key
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug
}

export function touchCustomerFromSession(
  existing: Customer | undefined,
  session: Session,
): Customer | null {
  const name = session.name.trim()
  if (!isValidCustomerName(name)) return null
  const id = existing?.id || customerIdFromName(name)
  if (!id) return null
  const now = Date.now()
  return {
    id,
    name: existing?.name && isValidCustomerName(existing.name) ? existing.name : name,
    nameKey: customerNameKey(name),
    lastVisitAt: Math.max(existing?.lastVisitAt || 0, session.updatedAt || now),
    createdAt: existing?.createdAt || session.createdAt || now,
    updatedAt: now,
  }
}

export function monthRange(monthKey: string): { start: string; end: string } {
  // monthKey = yyyy-MM
  const [y, m] = monthKey.split('-').map(Number)
  const start = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`
  const last = new Date(y, m, 0).getDate()
  const end = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`
  return { start, end }
}

export function currentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}
