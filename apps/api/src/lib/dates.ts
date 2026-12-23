export const ARGENTINA_TZ = 'America/Argentina/Buenos_Aires'

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ARGENTINA_TZ }).format(now)
}

export function isMonth(value: string): boolean {
  return MONTH_PATTERN.test(value)
}

export function monthOf(isoDate: string): string {
  return isoDate.slice(0, 7)
}

export function addMonths(month: string, amount: number): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number]
  const index = year * 12 + (monthNumber - 1) + amount
  const nextYear = Math.floor(index / 12)
  const nextMonth = (index % 12) + 1
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number]
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
}

export function monthRange(month: string): { from: string; to: string } {
  return { from: `${month}-01`, to: `${month}-${String(daysInMonth(month)).padStart(2, '0')}` }
}

export function monthsBetween(first: string, last: string): string[] {
  const months: string[] = []
  for (let current = first; current <= last; current = addMonths(current, 1)) months.push(current)
  return months
}

export function dayOfMonth(isoDate: string): number {
  return Number(isoDate.slice(8, 10))
}
