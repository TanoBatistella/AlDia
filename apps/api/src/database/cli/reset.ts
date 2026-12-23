import { config } from '../../config.js'
import { migrate, resetSchema } from '../migrate.js'
import { createPool } from '../pool.js'
import { DEMO_USER, seedDemo } from '../seed.js'

const db = createPool(config.databaseUrl)
try {
  await resetSchema(db)
  await migrate(db)
  const result = await seedDemo(db)
  console.log(`Base reiniciada. ${DEMO_USER.email} tiene ${result.movements} movimientos.`)
} finally {
  await db.end()
}
