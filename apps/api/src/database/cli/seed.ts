import { config } from '../../config.js'
import { migrate } from '../migrate.js'
import { createPool } from '../pool.js'
import { DEMO_USER, seedDemo } from '../seed.js'

const db = createPool(config.databaseUrl)
try {
  await migrate(db)
  const result = await seedDemo(db)
  console.log(`Usuario de ejemplo ${DEMO_USER.email} listo con ${result.movements} movimientos.`)
} finally {
  await db.end()
}
