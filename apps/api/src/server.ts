import { buildApp } from './app.js'
import { config } from './config.js'
import { migrate } from './database/migrate.js'
import { createPool } from './database/pool.js'
import { ensureDemo } from './database/seed.js'

const db = createPool(config.databaseUrl)
await migrate(db)
if (config.seedDemo) await ensureDemo(db)

const app = await buildApp({
  db,
  jwtSecret: config.jwtSecret,
  secureCookie: config.cookieSecure,
  webDist: config.webDist,
  clientIpHeader: config.clientIpHeader,
  logger: { level: config.isProduction ? 'info' : 'warn' },
})

const shutdown = async () => {
  await app.close()
  await db.end()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await app.listen({ port: config.port, host: config.host })
