import { HttpError, notFound } from '../../lib/errors.js'
import { withTransaction, type Db, type Queryable } from '../../database/pool.js'
import { DEFAULT_CATEGORIES, type CategoryTemplate } from './categories.defaults.js'
import type { CreateCategoryInput, UpdateCategoryInput } from './categories.schemas.js'

export interface Category {
  id: string
  kind: 'expense' | 'income'
  name: string
  color: string
  icon: string
  transactionCount: number
}

const SELECT_CATEGORY = `
  SELECT c.id, c.kind, c.name, c.color, c.icon,
         (SELECT count(*) FROM transactions t WHERE t.category_id = c.id) AS "transactionCount"
  FROM categories c
`

export async function createDefaultCategories(
  db: Queryable,
  userId: string,
  templates: CategoryTemplate[] = DEFAULT_CATEGORIES,
): Promise<void> {
  const values = templates.flatMap((template) => [template.kind, template.name, template.color, template.icon])
  const placeholders = templates
    .map((_, index) => `($1, $${index * 4 + 2}, $${index * 4 + 3}, $${index * 4 + 4}, $${index * 4 + 5})`)
    .join(', ')
  await db.query(`INSERT INTO categories (user_id, kind, name, color, icon) VALUES ${placeholders}`, [userId, ...values])
}

export async function listCategories(db: Queryable, userId: string): Promise<Category[]> {
  const { rows } = await db.query<Category>(
    `${SELECT_CATEGORY} WHERE c.user_id = $1 ORDER BY c.kind, lower(c.name)`,
    [userId],
  )
  return rows
}

export async function getCategory(db: Queryable, userId: string, id: string): Promise<Category> {
  const { rows } = await db.query<Category>(`${SELECT_CATEGORY} WHERE c.user_id = $1 AND c.id = $2`, [userId, id])
  const category = rows[0]
  if (!category) throw notFound('esa categoría')
  return category
}

async function ensureUniqueName(db: Queryable, userId: string, kind: string, name: string, exceptId?: string) {
  const { rowCount } = await db.query(
    `SELECT 1 FROM categories
     WHERE user_id = $1 AND kind = $2 AND lower(name) = lower($3) AND id IS DISTINCT FROM $4`,
    [userId, kind, name, exceptId ?? null],
  )
  if (rowCount) throw new HttpError(409, `Ya tenés una categoría llamada "${name}".`)
}

export async function createCategory(db: Queryable, userId: string, input: CreateCategoryInput): Promise<Category> {
  await ensureUniqueName(db, userId, input.kind, input.name)
  const { rows } = await db.query<{ id: string }>(
    'INSERT INTO categories (user_id, kind, name, color, icon) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [userId, input.kind, input.name, input.color, input.icon],
  )
  return getCategory(db, userId, rows[0]!.id)
}

export async function updateCategory(
  db: Queryable,
  userId: string,
  id: string,
  input: UpdateCategoryInput,
): Promise<Category> {
  const current = await getCategory(db, userId, id)
  if (input.name) await ensureUniqueName(db, userId, current.kind, input.name, id)
  await db.query(
    `UPDATE categories
     SET name = COALESCE($3, name), color = COALESCE($4, color), icon = COALESCE($5, icon)
     WHERE user_id = $1 AND id = $2`,
    [userId, id, input.name ?? null, input.color ?? null, input.icon ?? null],
  )
  return getCategory(db, userId, id)
}

export async function deleteCategory(db: Db, userId: string, id: string, moveTo?: string): Promise<void> {
  const category = await getCategory(db, userId, id)

  if (category.transactionCount > 0 && !moveTo) {
    throw new HttpError(409, 'Esta categoría tiene movimientos. Elegí a qué categoría pasarlos antes de borrarla.', {
      transactionCount: category.transactionCount,
    })
  }

  if (moveTo) {
    if (moveTo === id) throw new HttpError(400, 'Elegí una categoría distinta para pasar los movimientos.')
    const target = await getCategory(db, userId, moveTo)
    if (target.kind !== category.kind) {
      throw new HttpError(400, 'Los movimientos solo pueden pasar a una categoría del mismo tipo.')
    }
  }

  await withTransaction(db, async (client) => {
    if (moveTo) {
      await client.query('UPDATE transactions SET category_id = $3 WHERE user_id = $1 AND category_id = $2', [
        userId,
        id,
        moveTo,
      ])
    }
    await client.query('DELETE FROM categories WHERE user_id = $1 AND id = $2', [userId, id])
  })
}
