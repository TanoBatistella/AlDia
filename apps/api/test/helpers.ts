import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app.js'
import { config } from '../src/config.js'
import { createPool, type Db } from '../src/database/pool.js'

export interface TestContext {
  app: FastifyInstance
  db: Db
}

export function useTestApp(options: { authAttemptsPerMinute?: number; clientIpHeader?: string } = {}): TestContext {
  const context = {} as TestContext

  beforeAll(async () => {
    context.db = createPool(config.testDatabaseUrl)
    context.app = await buildApp({
      db: context.db,
      jwtSecret: 'clave-de-pruebas',
      authAttemptsPerMinute: options.authAttemptsPerMinute ?? 1000,
      clientIpHeader: options.clientIpHeader,
    })
    await context.app.ready()
  })

  afterAll(async () => {
    await context.app.close()
    await context.db.end()
  })

  return context
}

export interface Session {
  cookie: string
  user: { id: string; name: string; email: string }
}

export async function signUp(app: FastifyInstance, name = 'Persona de Prueba'): Promise<Session> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { name, email: `prueba-${randomUUID()}@aldia.test`, password: 'clave-segura-123' },
  })
  if (response.statusCode !== 201) throw new Error(`No se pudo registrar: ${response.body}`)
  const cookie = response.cookies.find((item) => item.name === 'aldia_session')
  return { cookie: `aldia_session=${cookie!.value}`, user: response.json() }
}

export async function categoryId(app: FastifyInstance, session: Session, name: string): Promise<string> {
  const response = await app.inject({ method: 'GET', url: '/api/categories', headers: { cookie: session.cookie } })
  const category = (response.json() as { id: string; name: string }[]).find((item) => item.name === name)
  if (!category) throw new Error(`No existe la categoría ${name}`)
  return category.id
}

export function request(app: FastifyInstance, session: Session) {
  const send = (method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', url: string, payload?: object) =>
    app.inject({ method, url, payload, headers: { cookie: session.cookie } })
  return {
    get: (url: string) => send('GET', url),
    post: (url: string, payload: object) => send('POST', url, payload),
    patch: (url: string, payload: object) => send('PATCH', url, payload),
    put: (url: string, payload: object) => send('PUT', url, payload),
    delete: (url: string) => send('DELETE', url),
  }
}
