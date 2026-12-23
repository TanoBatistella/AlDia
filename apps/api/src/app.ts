import { existsSync } from 'node:fs'
import path from 'node:path'
import Fastify, { type FastifyServerOptions } from 'fastify'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import type { Db } from './database/pool.js'
import { errorHandler } from './lib/errors.js'
import authPlugin from './plugins/auth.js'
import { authRoutes } from './features/auth/auth.routes.js'
import { categoriesRoutes } from './features/categories/categories.routes.js'
import { transactionsRoutes } from './features/transactions/transactions.routes.js'
import { budgetsRoutes } from './features/budgets/budgets.routes.js'
import { dashboardRoutes } from './features/dashboard/dashboard.routes.js'
import { insightsRoutes } from './features/insights/insights.routes.js'

declare module 'fastify' {
  interface FastifyInstance {
    db: Db
  }
}

export interface AppOptions {
  db: Db
  jwtSecret: string
  secureCookie?: boolean
  webDist?: string
  authAttemptsPerMinute?: number
  clientIpHeader?: string
  logger?: FastifyServerOptions['logger']
}

export async function buildApp(options: AppOptions) {
  const app = Fastify({ logger: options.logger ?? false })

  app.decorate('db', options.db)
  app.setErrorHandler(errorHandler)

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: { 'img-src': ["'self'", 'data:'], 'upgrade-insecure-requests': null },
    },
  })
  await app.register(rateLimit, {
    global: false,
    keyGenerator: (request) => {
      const forwardedIp = options.clientIpHeader && request.headers[options.clientIpHeader]
      return typeof forwardedIp === 'string' ? forwardedIp : request.ip
    },
  })
  await app.register(authPlugin, { secret: options.jwtSecret, secureCookie: options.secureCookie ?? false })

  await app.register(
    async (api) => {
      api.get('/health', async () => {
        await options.db.query('SELECT 1')
        return { status: 'ok' }
      })

      await api.register(authRoutes, {
        prefix: '/auth',
        attemptsPerMinute: options.authAttemptsPerMinute ?? 10,
      })

      await api.register(async (privateApi) => {
        privateApi.addHook('onRequest', privateApi.authenticate)
        await privateApi.register(categoriesRoutes, { prefix: '/categories' })
        await privateApi.register(transactionsRoutes, { prefix: '/transactions' })
        await privateApi.register(budgetsRoutes, { prefix: '/budgets' })
        await privateApi.register(dashboardRoutes, { prefix: '/dashboard' })
        await privateApi.register(insightsRoutes, { prefix: '/insights' })
      })
    },
    { prefix: '/api' },
  )

  const webDist = options.webDist
  const servesWeb = Boolean(webDist && existsSync(path.join(webDist, 'index.html')))
  if (servesWeb) {
    await app.register(fastifyStatic, { root: webDist!, wildcard: false })
  }

  app.setNotFoundHandler((request, reply) => {
    if (servesWeb && request.method === 'GET' && !request.url.startsWith('/api')) {
      return reply.sendFile('index.html')
    }
    return reply.code(404).send({ message: 'No encontramos lo que buscabas.' })
  })

  return app
}
