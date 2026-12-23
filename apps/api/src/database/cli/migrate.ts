import { config } from '../../config.js'
import { migrate } from '../migrate.js'
import { createPool } from '../pool.js'

const db = createPool(config.databaseUrl)
try {
  const applied = await migrate(db)
  console.log(applied.length ? `Migraciones aplicadas: ${applied.join(', ')}` : 'La base ya estaba al día.')
} finally {
  await db.end()
}
