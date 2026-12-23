import { monthOf } from '../../lib/dates.js'

export interface Movement {
  categoryId: string
  note: string
  amount: number
  occurredOn: string
}

export interface RecurringExpense {
  categoryId: string
  note: string
  averageAmount: number
  months: number
  lastDate: string
  lastAmount: number
  yearlyCost: number
}

export interface CategoryChange {
  categoryId: string
  current: number
  previous: number
  delta: number
  deltaPct: number | null
}

const round = (value: number) => Math.round(value * 100) / 100

export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 1000) / 10
}

export function normalizeNote(note: string): string {
  return note
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function sumBy<T>(items: T[], key: (item: T) => string, value: (item: T) => number): Map<string, number> {
  const totals = new Map<string, number>()
  for (const item of items) totals.set(key(item), round((totals.get(key(item)) ?? 0) + value(item)))
  return totals
}

export function projectMonthTotal(totalToDate: number, daysElapsed: number, daysInMonth: number): number {
  if (daysElapsed <= 0) return totalToDate
  return Math.round((totalToDate / daysElapsed) * daysInMonth)
}

export function compareCategories(current: Map<string, number>, previous: Map<string, number>): CategoryChange[] {
  const ids = new Set([...current.keys(), ...previous.keys()])
  return [...ids]
    .map((categoryId) => {
      const now = current.get(categoryId) ?? 0
      const before = previous.get(categoryId) ?? 0
      return {
        categoryId,
        current: now,
        previous: before,
        delta: round(now - before),
        deltaPct: percentChange(now, before),
      }
    })
    .sort((a, b) => b.delta - a.delta)
}

export function detectGrowing(
  series: { categoryId: string; totals: number[] }[],
  minGrowthPct = 15,
): { categoryId: string; totals: number[]; growthPct: number }[] {
  return series
    .flatMap(({ categoryId, totals }) => {
      const recent = totals.slice(-3)
      if (recent.length < 3 || recent[0]! <= 0) return []
      const increasing = recent.every((value, index) => index === 0 || value > recent[index - 1]!)
      const growthPct = percentChange(recent[2]!, recent[0]!) ?? 0
      return increasing && growthPct >= minGrowthPct ? [{ categoryId, totals, growthPct }] : []
    })
    .sort((a, b) => b.growthPct - a.growthPct)
}

export function detectRecurring(movements: Movement[], minMonths = 3, maxVariation = 0.2): RecurringExpense[] {
  const groups = new Map<string, Movement[]>()
  for (const movement of movements) {
    const note = normalizeNote(movement.note)
    if (!note) continue
    const key = `${movement.categoryId}|${note}`
    groups.set(key, [...(groups.get(key) ?? []), movement])
  }

  const recurring: RecurringExpense[] = []
  for (const group of groups.values()) {
    const perMonth = sumBy(group, (movement) => monthOf(movement.occurredOn), (movement) => movement.amount)
    if (perMonth.size < minMonths || group.length / perMonth.size > 1.25) continue

    const amounts = [...perMonth.values()]
    const mean = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length
    const variance = amounts.reduce((sum, amount) => sum + (amount - mean) ** 2, 0) / amounts.length
    if (Math.sqrt(variance) / mean > maxVariation) continue

    const last = [...group].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))[0]!
    recurring.push({
      categoryId: last.categoryId,
      note: last.note.trim(),
      averageAmount: Math.round(mean),
      months: perMonth.size,
      lastDate: last.occurredOn,
      lastAmount: last.amount,
      yearlyCost: Math.round(mean * 12),
    })
  }

  return recurring.sort((a, b) => b.averageAmount - a.averageAmount)
}

export function summarizeSmallExpenses(movements: Movement[], threshold: number) {
  const small = movements.filter((movement) => movement.amount <= threshold)
  const total = round(small.reduce((sum, movement) => sum + movement.amount, 0))
  const overall = movements.reduce((sum, movement) => sum + movement.amount, 0)
  return {
    threshold,
    count: small.length,
    total,
    share: overall > 0 ? Math.round((total / overall) * 1000) / 10 : 0,
  }
}
