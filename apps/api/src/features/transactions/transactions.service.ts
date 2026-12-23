import { HttpError, notFound } from '../../lib/errors.js'
import type { Queryable } from '../../database/pool.js'
import { getCategory } from '../categories/categories.service.js'
import type {
  CreateTransactionInput,
  ListTransactionsQuery,
  UpdateTransactionInput,
} from './transactions.schemas.js'

export interface Transaction {
  id: string
  kind: 'expense' | 'income'
  amount: number
  occurredOn: string
  note: string
  category: { id: string; name: string; color: string; icon: string }
}

export const SELECT_TRANSACTION = `
  SELECT t.id, t.kind, t.amount, t.occurred_on AS "occurredOn", t.note,
         json_build_object('id', c.id, 'name', c.name, 'color', c.color, 'icon', c.icon) AS category
  FROM transactions t
  JOIN categories c ON c.id = t.category_id
`

const ORDER_BY: Record<ListTransactionsQuery['sort'], string> = {
  date_desc: 't.occurred_on DESC, t.created_at DESC',
  date_asc: 't.occurred_on ASC, t.created_at ASC',
  amount_desc: 't.amount DESC, t.occurred_on DESC',
  amount_asc: 't.amount ASC, t.occurred_on DESC',
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

export async function listTransactions(db: Queryable, userId: string, query: ListTransactionsQuery) {
  const conditions = ['t.user_id = $1']
  const params: unknown[] = [userId]
  const add = (sql: string, value: unknown) => {
    params.push(value)
    conditions.push(sql.replaceAll('?', `$${params.length}`))
  }

  if (query.kind) add('t.kind = ?', query.kind)
  if (query.categoryId) add('t.category_id = ?', query.categoryId)
  if (query.from) add('t.occurred_on >= ?', query.from)
  if (query.to) add('t.occurred_on <= ?', query.to)
  if (query.q) add('(t.note ILIKE ? OR c.name ILIKE ?)', `%${escapeLike(query.q)}%`)

  const where = conditions.join(' AND ')
  const offset = (query.page - 1) * query.pageSize

  const [items, summary] = await Promise.all([
    db.query<Transaction>(
      `${SELECT_TRANSACTION} WHERE ${where} ORDER BY ${ORDER_BY[query.sort]} LIMIT ${query.pageSize} OFFSET ${offset}`,
      params,
    ),
    db.query<{ total: number; expense: number; income: number }>(
      `SELECT count(*) AS total,
              COALESCE(sum(t.amount) FILTER (WHERE t.kind = 'expense'), 0) AS expense,
              COALESCE(sum(t.amount) FILTER (WHERE t.kind = 'income'), 0) AS income
       FROM transactions t JOIN categories c ON c.id = t.category_id
       WHERE ${where}`,
      params,
    ),
  ])

  const totals = summary.rows[0]!
  return {
    items: items.rows,
    total: totals.total,
    page: query.page,
    pageSize: query.pageSize,
    totals: { expense: totals.expense, income: totals.income },
  }
}

export async function getTransaction(db: Queryable, userId: string, id: string): Promise<Transaction> {
  const { rows } = await db.query<Transaction>(`${SELECT_TRANSACTION} WHERE t.user_id = $1 AND t.id = $2`, [
    userId,
    id,
  ])
  const transaction = rows[0]
  if (!transaction) throw notFound('ese movimiento')
  return transaction
}

async function ensureCategoryMatches(db: Queryable, userId: string, categoryId: string, kind: string) {
  const category = await getCategory(db, userId, categoryId)
  if (category.kind !== kind) {
    throw new HttpError(
      400,
      kind === 'expense' ? 'Elegí una categoría de gastos.' : 'Elegí una categoría de ingresos.',
    )
  }
}

export async function createTransaction(
  db: Queryable,
  userId: string,
  input: CreateTransactionInput,
): Promise<Transaction> {
  await ensureCategoryMatches(db, userId, input.categoryId, input.kind)
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO transactions (user_id, category_id, kind, amount, occurred_on, note)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [userId, input.categoryId, input.kind, input.amount, input.occurredOn, input.note],
  )
  return getTransaction(db, userId, rows[0]!.id)
}

export async function updateTransaction(
  db: Queryable,
  userId: string,
  id: string,
  input: UpdateTransactionInput,
): Promise<Transaction> {
  const current = await getTransaction(db, userId, id)
  const next = {
    kind: input.kind ?? current.kind,
    categoryId: input.categoryId ?? current.category.id,
    amount: input.amount ?? current.amount,
    occurredOn: input.occurredOn ?? current.occurredOn,
    note: input.note ?? current.note,
  }
  await ensureCategoryMatches(db, userId, next.categoryId, next.kind)
  await db.query(
    `UPDATE transactions
     SET kind = $3, category_id = $4, amount = $5, occurred_on = $6, note = $7, updated_at = now()
     WHERE user_id = $1 AND id = $2`,
    [userId, id, next.kind, next.categoryId, next.amount, next.occurredOn, next.note],
  )
  return getTransaction(db, userId, id)
}

export async function deleteTransaction(db: Queryable, userId: string, id: string): Promise<void> {
  const { rowCount } = await db.query('DELETE FROM transactions WHERE user_id = $1 AND id = $2', [userId, id])
  if (!rowCount) throw notFound('ese movimiento')
}
