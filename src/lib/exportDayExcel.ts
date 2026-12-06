import * as XLSX from 'xlsx'
import type { Session } from '../types'
import { sessionTotal } from '../types'
import { formatTime12 } from './time'

const HEADERS = [
  'Name',
  'Type',
  'Console',
  'Start time',
  'End time',
  'Price',
  'Drinks',
  'Chips',
  'Food',
  'Total Price',
  'Mode of payment',
  'Status',
  'Pending',
  'Credit',
  'User Assigned',
  'Game',
] as const

function blankZero(value: number | undefined): number | '' {
  if (!value) return ''
  return value
}

function paymentLabel(s: Session): string {
  const parts: string[] = []
  if (s.alreadyPaid) parts.push(`Already ₹${s.alreadyPaid}`)
  if (s.paymentMode === 'Split' || (s.cashPaid != null && s.upiPaid != null)) {
    parts.push(`Cash ₹${s.cashPaid || 0} + UPI ₹${s.upiPaid || 0}`)
  } else if (s.paymentMode === 'UPI' || s.paymentMode === 'Card') {
    parts.push(s.upiPaid ? `UPI ₹${s.upiPaid}` : 'Online')
  } else if (s.cashPaid) {
    parts.push(`Cash ₹${s.cashPaid}`)
  } else {
    parts.push(s.paymentMode || 'Cash')
  }
  return parts.join(' · ')
}

function sortSessions(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => {
    const byStart = (a.startTime || '').localeCompare(b.startTime || '')
    if (byStart !== 0) return byStart
    return (a.createdAt || 0) - (b.createdAt || 0)
  })
}

export function exportDayExcel(sessions: Session[], dateKey: string): void {
  const rows = sortSessions(sessions).map((s) => [
    s.name || '',
    s.type || '',
    s.console || '',
    s.startTime ? formatTime12(s.startTime) : '',
    s.endTime ? formatTime12(s.endTime) : 'Open',
    blankZero(s.price),
    blankZero(s.drinks),
    blankZero(s.chips),
    blankZero(s.food),
    sessionTotal(s) || '',
    paymentLabel(s),
    s.status || '',
    blankZero(s.pending),
    blankZero(s.credit),
    s.friends || '',
    s.game || '',
  ])

  const sheet = XLSX.utils.aoa_to_sheet([HEADERS as unknown as string[], ...rows])
  sheet['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 8 },
    { wch: 11 },
    { wch: 14 },
    { wch: 9 },
    { wch: 9 },
    { wch: 9 },
    { wch: 16 },
    { wch: 14 },
  ]

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Daily Log')
  XLSX.writeFile(book, `gaming-zone-${dateKey}.xlsx`)
}
