import type { FastifyPluginAsync } from 'fastify'
import { SESSION_COOKIE } from '../../plugins/auth.js'
import { loginSchema, registerSchema } from './auth.schemas.js'
import { authenticateUser, findUser, registerUser } from './auth.service.js'

interface AuthRoutesOptions {
  attemptsPerMinute: number
}

export const authRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (app, options) => {
  const rateLimit = { rateLimit: { max: options.attemptsPerMinute, timeWindow: '1 minute' } }

  app.post('/register', { config: rateLimit }, async (request, reply) => {
    const input = registerSchema.parse(request.body)
    const user = await registerUser(app.db, input)
    await app.startSession(reply, user.id)
    return reply.code(201).send(user)
  })

  app.post('/login', { config: rateLimit }, async (request, reply) => {
    const input = loginSchema.parse(request.body)
    const user = await authenticateUser(app.db, input)
    await app.startSession(reply, user.id)
    return user
  })

  app.post('/logout', async (_request, reply) => {
    reply.clearCookie(SESSION_COOKIE, { path: '/' })
    return reply.code(204).send()
  })

  app.get('/me', { onRequest: app.authenticate }, async (request) => findUser(app.db, request.user.sub))
}
