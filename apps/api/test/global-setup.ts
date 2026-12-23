import { config } from '../src/config.js'
import { migrate, resetSchema } from '../src/database/migrate.js'
import { createPool } from '../src/database/pool.js'

export default async function setup() {
  const db = createPool(config.testDatabaseUrl)
  try {
    await resetSchema(db)
    await migrate(db)
  } finally {
    await db.end()
  }
}
