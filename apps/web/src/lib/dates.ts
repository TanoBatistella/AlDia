const pad = (value: number) => String(value).padStart(2, '0')

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now)
}

export function currentMonth(now: Date = new Date()): string {
  return todayIso(now).slice(0, 7)
}

export function addMonths(month: string, amount: number): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number]
  const index = year * 12 + monthNumber - 1 + amount
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

export function monthRange(month: string): { from: string; to: string } {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number]
  const lastDay = new Date(year, monthNumber, 0).getDate()
  return { from: `${month}-01`, to: `${month}-${pad(lastDay)}` }
}
