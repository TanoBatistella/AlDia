import pg from 'pg'

pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value)
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (value) => Number(value))
pg.types.setTypeParser(pg.types.builtins.INT8, (value) => Number(value))

export type Db = pg.Pool
export type Queryable = pg.Pool | pg.PoolClient

export function createPool(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: 10 })
  pool.on('error', (error) => console.error('Se cortó una conexión inactiva con la base:', error.message))
  return pool
}

export async function withTransaction<T>(db: Db, work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
