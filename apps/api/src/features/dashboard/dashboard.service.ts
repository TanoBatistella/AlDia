import { monthRange } from '../../lib/dates.js'
import type { Queryable } from '../../database/pool.js'
import { listBudgets } from '../budgets/budgets.service.js'
import { SELECT_TRANSACTION, type Transaction } from '../transactions/transactions.service.js'

interface CategoryTotal {
  id: string
  name: string
  color: string
  icon: string
  total: number
  count: number
}

export async function getDashboard(db: Queryable, userId: string, month: string) {
  const { from, to } = monthRange(month)
  const year = month.slice(0, 4)

  const [summary, byCategory, monthly, largest, recent, budgets] = await Promise.all([
    db.query<{ expenseCount: number; expenseTotal: number; incomeTotal: number }>(
      `SELECT count(*) FILTER (WHERE kind = 'expense') AS "expenseCount",
              COALESCE(sum(amount) FILTER (WHERE kind = 'expense'), 0) AS "expenseTotal",
              COALESCE(sum(amount) FILTER (WHERE kind = 'income'), 0) AS "incomeTotal"
       FROM transactions
       WHERE user_id = $1 AND occurred_on BETWEEN $2 AND $3`,
      [userId, from, to],
    ),
    db.query<CategoryTotal>(
      `SELECT c.id, c.name, c.color, c.icon, sum(t.amount) AS total, count(*) AS count
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE t.user_id = $1 AND t.kind = 'expense' AND t.occurred_on BETWEEN $2 AND $3
       GROUP BY c.id
       ORDER BY total DESC`,
      [userId, from, to],
    ),
    db.query<{ month: string; expense: number; income: number }>(
      `SELECT to_char(m, 'YYYY-MM') AS month,
              COALESCE(sum(t.amount) FILTER (WHERE t.kind = 'expense'), 0) AS expense,
              COALESCE(sum(t.amount) FILTER (WHERE t.kind = 'income'), 0) AS income
       FROM generate_series(make_date($2::int, 1, 1), make_date($2::int, 12, 1), interval '1 month') AS m
       LEFT JOIN transactions t
         ON t.user_id = $1 AND date_trunc('month', t.occurred_on) = m
       GROUP BY m
       ORDER BY m`,
      [userId, year],
    ),
    db.query<Transaction>(
      `${SELECT_TRANSACTION}
       WHERE t.user_id = $1 AND t.kind = 'expense' AND t.occurred_on BETWEEN $2 AND $3
       ORDER BY t.amount DESC LIMIT 1`,
      [userId, from, to],
    ),
    db.query<Transaction>(
      `${SELECT_TRANSACTION} WHERE t.user_id = $1 ORDER BY t.occurred_on DESC, t.created_at DESC LIMIT 6`,
      [userId],
    ),
    listBudgets(db, userId, month),
  ])

  const totals = summary.rows[0]!
  return {
    month,
    summary: {
      expenseCount: totals.expenseCount,
      expenseTotal: totals.expenseTotal,
      incomeTotal: totals.incomeTotal,
      balance: Math.round((totals.incomeTotal - totals.expenseTotal) * 100) / 100,
      topCategory: byCategory.rows[0] ?? null,
      largestExpense: largest.rows[0] ?? null,
    },
    monthly: monthly.rows,
    byCategory: byCategory.rows,
    alerts: budgets.alerts,
    recent: recent.rows,
  }
}
