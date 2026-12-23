import {
  addMonths,
  dayOfMonth,
  daysInMonth,
  monthOf,
  monthRange,
  monthsBetween,
  todayIso,
} from '../../lib/dates.js'
import type { Queryable } from '../../database/pool.js'
import {
  compareCategories,
  detectGrowing,
  detectRecurring,
  percentChange,
  projectMonthTotal,
  summarizeSmallExpenses,
  sumBy,
  type Movement,
} from './insights.logic.js'

export const SMALL_EXPENSE_THRESHOLD = 15000

interface CategoryInfo {
  id: string
  name: string
  color: string
  icon: string
}

interface MovementRow extends Movement {
  id: string
}

const sum = (movements: Movement[]) =>
  Math.round(movements.reduce((total, movement) => total + movement.amount, 0) * 100) / 100

export async function getInsights(db: Queryable, userId: string, month: string, today = todayIso()) {
  const isCurrentMonth = monthOf(today) === month
  const totalDays = daysInMonth(month)
  const daysElapsed = isCurrentMonth ? dayOfMonth(today) : totalDays
  const previousMonth = addMonths(month, -1)
  const previousCutoff = Math.min(daysElapsed, daysInMonth(previousMonth))
  const lastFullMonth = isCurrentMonth ? previousMonth : month
  const firstMonth = addMonths(lastFullMonth, -5)
  const historyMonths = monthsBetween(firstMonth, lastFullMonth)

  const [categoriesResult, movementsResult] = await Promise.all([
    db.query<CategoryInfo>(
      `SELECT id, name, color, icon FROM categories WHERE user_id = $1 AND kind = 'expense'`,
      [userId],
    ),
    db.query<MovementRow>(
      `SELECT id, category_id AS "categoryId", note, amount, occurred_on AS "occurredOn"
       FROM transactions
       WHERE user_id = $1 AND kind = 'expense' AND occurred_on BETWEEN $2 AND $3
       ORDER BY occurred_on`,
      [userId, `${firstMonth}-01`, monthRange(month).to],
    ),
  ])

  const categories = new Map(categoriesResult.rows.map((category) => [category.id, category]))
  const movements = movementsResult.rows
  const inMonth = (target: string, cutoff = 31) =>
    movements.filter((movement) => monthOf(movement.occurredOn) === target && dayOfMonth(movement.occurredOn) <= cutoff)

  const current = inMonth(month, daysElapsed)
  const previousSamePeriod = inMonth(previousMonth, previousCutoff)
  const currentTotal = sum(current)
  const previousSameTotal = sum(previousSamePeriod)
  const lastThree = [1, 2, 3].map((offset) => sum(inMonth(addMonths(month, -offset))))

  const changes = compareCategories(
    sumBy(current, (movement) => movement.categoryId, (movement) => movement.amount),
    sumBy(previousSamePeriod, (movement) => movement.categoryId, (movement) => movement.amount),
  )
  const withCategory = <T extends { categoryId: string }>(item: T) => ({
    ...item,
    category: categories.get(item.categoryId) ?? null,
  })

  const series = [...categories.keys()].map((categoryId) => ({
    categoryId,
    totals: historyMonths.map((target) =>
      sum(inMonth(target).filter((movement) => movement.categoryId === categoryId)),
    ),
  }))

  const recurringWindow = new Set(monthsBetween(addMonths(lastFullMonth, -3), month))
  const recurring = detectRecurring(movements.filter((movement) => recurringWindow.has(monthOf(movement.occurredOn))))

  return {
    month,
    isCurrentMonth,
    daysElapsed,
    daysInMonth: totalDays,
    totals: {
      current: currentTotal,
      previousSamePeriod: previousSameTotal,
      previousFull: lastThree[0]!,
      averageLast3: Math.round(lastThree.reduce((total, value) => total + value, 0) / 3),
      projection: isCurrentMonth ? projectMonthTotal(currentTotal, daysElapsed, totalDays) : currentTotal,
      changePct: percentChange(currentTotal, previousSameTotal),
    },
    categoryChanges: {
      increases: changes.filter((change) => change.delta > 0).slice(0, 5).map(withCategory),
      decreases: changes
        .filter((change) => change.delta < 0)
        .reverse()
        .slice(0, 3)
        .map(withCategory),
    },
    growing: detectGrowing(series).map((item) => ({ ...withCategory(item), months: historyMonths })),
    recurring: recurring.map(withCategory),
    recurringMonthlyTotal: recurring.reduce((total, item) => total + item.averageAmount, 0),
    smallExpenses: summarizeSmallExpenses(current, SMALL_EXPENSE_THRESHOLD),
    topExpenses: [...current]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
      .map(withCategory),
  }
}
