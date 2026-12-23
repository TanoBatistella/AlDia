import bcrypt from 'bcryptjs'
import { HttpError } from '../../lib/errors.js'
import { withTransaction, type Db, type Queryable } from '../../database/pool.js'
import { createDefaultCategories } from '../categories/categories.service.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
}

const PASSWORD_ROUNDS = 10
const USER_COLUMNS = 'id, name, email, created_at AS "createdAt"'

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, PASSWORD_ROUNDS)
}

export async function registerUser(db: Db, input: RegisterInput): Promise<User> {
  const existing = await db.query('SELECT 1 FROM users WHERE lower(email) = $1', [input.email])
  if (existing.rowCount) throw new HttpError(409, 'Ya hay una cuenta con ese email. Probá ingresar.')

  const passwordHash = await hashPassword(input.password)
  return withTransaction(db, async (client) => {
    const { rows } = await client.query<User>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
      [input.name, input.email, passwordHash],
    )
    const user = rows[0]!
    await createDefaultCategories(client, user.id)
    return user
  })
}

export async function authenticateUser(db: Queryable, input: LoginInput): Promise<User> {
  const { rows } = await db.query<User & { passwordHash: string }>(
    `SELECT ${USER_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE lower(email) = $1`,
    [input.email],
  )
  const row = rows[0]
  const valid = row ? await bcrypt.compare(input.password, row.passwordHash) : false
  if (!row || !valid) throw new HttpError(401, 'El email o la contraseña no coinciden.')
  const { passwordHash: _passwordHash, ...user } = row
  return user
}

export async function findUser(db: Queryable, id: string): Promise<User> {
  const { rows } = await db.query<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id])
  const user = rows[0]
  if (!user) throw new HttpError(401, 'Tu sesión venció. Volvé a ingresar.')
  return user
}
