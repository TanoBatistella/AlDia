import { HttpError, notFound } from '../../lib/errors.js'
import { monthRange } from '../../lib/dates.js'
import type { Queryable } from '../../database/pool.js'
import { getCategory } from '../categories/categories.service.js'
import { budgetPercent, budgetStatus, type BudgetStatus } from './budgets.logic.js'

export interface BudgetLine {
  categoryId: string
  name: string
  color: string
  icon: string
  spent: number
  budget: { amount: number; alertAt: number } | null
  percent: number | null
  status: BudgetStatus | null
  remaining: number | null
}

interface BudgetRow {
  categoryId: string
  name: string
  color: string
  icon: string
  spent: number
  amount: number | null
  alertAt: number | null
}

export async function listBudgets(db: Queryable, userId: string, month: string) {
  const { from, to } = monthRange(month)
  const { rows } = await db.query<BudgetRow>(
    `SELECT c.id AS "categoryId", c.name, c.color, c.icon,
            COALESCE((SELECT sum(t.amount) FROM transactions t
                      WHERE t.category_id = c.id AND t.occurred_on BETWEEN $2 AND $3), 0) AS spent,
            b.amount, b.alert_at AS "alertAt"
     FROM categories c
     LEFT JOIN budgets b ON b.category_id = c.id
     WHERE c.user_id = $1 AND c.kind = 'expense'
     ORDER BY b.amount IS NULL, lower(c.name)`,
    [userId, from, to],
  )

  const items: BudgetLine[] = rows.map((row) => {
    const hasBudget = row.amount !== null && row.alertAt !== null
    return {
      categoryId: row.categoryId,
      name: row.name,
      color: row.color,
      icon: row.icon,
      spent: row.spent,
      budget: hasBudget ? { amount: row.amount!, alertAt: row.alertAt! } : null,
      percent: hasBudget ? budgetPercent(row.spent, row.amount!) : null,
      status: hasBudget ? budgetStatus(row.spent, row.amount!, row.alertAt!) : null,
      remaining: hasBudget ? Math.round((row.amount! - row.spent) * 100) / 100 : null,
    }
  })

  const withBudget = items.filter((item) => item.budget)
  return {
    month,
    items,
    totals: {
      budgeted: withBudget.reduce((sum, item) => sum + item.budget!.amount, 0),
      spent: withBudget.reduce((sum, item) => sum + item.spent, 0),
    },
    alerts: withBudget.filter((item) => item.status !== 'ok'),
  }
}

export async function upsertBudget(
  db: Queryable,
  userId: string,
  categoryId: string,
  input: { amount: number; alertAt: number },
) {
  const category = await getCategory(db, userId, categoryId)
  if (category.kind !== 'expense') throw new HttpError(400, 'Solo podés presupuestar categorías de gastos.')
  const { rows } = await db.query<{ categoryId: string; amount: number; alertAt: number }>(
    `INSERT INTO budgets (user_id, category_id, amount, alert_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (category_id) DO UPDATE SET amount = EXCLUDED.amount, alert_at = EXCLUDED.alert_at, updated_at = now()
     RETURNING category_id AS "categoryId", amount, alert_at AS "alertAt"`,
    [userId, categoryId, input.amount, input.alertAt],
  )
  return rows[0]!
}

export async function deleteBudget(db: Queryable, userId: string, categoryId: string): Promise<void> {
  const { rowCount } = await db.query('DELETE FROM budgets WHERE user_id = $1 AND category_id = $2', [
    userId,
    categoryId,
  ])
  if (!rowCount) throw notFound('ese presupuesto')
}
