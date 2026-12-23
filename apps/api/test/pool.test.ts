import { afterEach, describe, expect, it, vi } from 'vitest'
import { config } from '../src/config.js'
import { createPool } from '../src/database/pool.js'

describe('pool de conexiones', () => {
  afterEach(() => vi.restoreAllMocks())

  it('sigue funcionando cuando la base corta una conexión inactiva', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const db = createPool(config.testDatabaseUrl)
    const client = await db.connect()
    const cut = new Promise((resolve) => db.once('error', resolve))
    client.release()
    db.emit('error', new Error('terminating connection'), client)
    await cut
    expect(log).toHaveBeenCalledOnce()
    expect((await db.query('SELECT 1 AS ok')).rows).toEqual([{ ok: 1 }])
    await db.end()
  })
})
