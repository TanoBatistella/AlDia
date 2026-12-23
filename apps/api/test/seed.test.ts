import { describe, expect, it } from 'vitest'
import { DEMO_USER, ensureDemo } from '../src/database/seed.js'
import { useTestApp } from './helpers.js'

describe('cuenta de ejemplo', () => {
  const context = useTestApp()

  it('se crea una sola vez y conserva los cambios al reiniciar', async () => {
    const { db } = context
    await db.query('DELETE FROM users WHERE email = $1', [DEMO_USER.email])
    expect(await ensureDemo(db)).toBe(true)

    const count = async () => {
      const { rows } = await db.query<{ total: number }>(
        'SELECT count(*) AS total FROM transactions t JOIN users u ON u.id = t.user_id WHERE u.email = $1',
        [DEMO_USER.email],
      )
      return rows[0]!.total
    }
    await db.query('DELETE FROM transactions WHERE id = (SELECT t.id FROM transactions t JOIN users u ON u.id = t.user_id WHERE u.email = $1 LIMIT 1)', [
      DEMO_USER.email,
    ])
    const total = await count()
    expect(total).toBeGreaterThan(300)
    expect(await ensureDemo(db)).toBe(false)
    expect(await count()).toBe(total)
  })
})
