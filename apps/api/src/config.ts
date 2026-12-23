import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const envFile = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

const isProduction = process.env.NODE_ENV === 'production'

function required(name: string, fallback: string): string {
  const value = process.env[name]
  if (value) return value
  if (isProduction) throw new Error(`Falta la variable de entorno ${name}`)
  return fallback
}

export const config = {
  isProduction,
  port: Number(process.env.PORT ?? 4100),
  host: process.env.HOST ?? (isProduction ? '0.0.0.0' : '127.0.0.1'),
  databaseUrl: required('DATABASE_URL', 'postgres://aldia:aldia@localhost:5436/aldia'),
  testDatabaseUrl: process.env.TEST_DATABASE_URL ?? 'postgres://aldia:aldia@localhost:5436/aldia_test',
  jwtSecret: required('JWT_SECRET', 'aldia-clave-solo-para-desarrollo-local'),
  cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : isProduction,
  clientIpHeader: process.env.CLIENT_IP_HEADER?.toLowerCase(),
  seedDemo: process.env.SEED_DEMO === 'true',
  webDist: process.env.WEB_DIST ?? fileURLToPath(new URL('../../web/dist', import.meta.url)),
}

export type AppConfig = typeof config
