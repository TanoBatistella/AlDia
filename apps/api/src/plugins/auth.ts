import fp from 'fastify-plugin'
import fastifyCookie from '@fastify/cookie'
import fastifyJwt from '@fastify/jwt'
import type { FastifyReply, FastifyRequest } from 'fastify'
import { HttpError } from '../lib/errors.js'

export const SESSION_COOKIE = 'aldia_session'
const SESSION_DAYS = 14

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string }
    user: { sub: string }
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>
    startSession: (reply: FastifyReply, userId: string) => Promise<void>
  }
}

interface AuthOptions {
  secret: string
  secureCookie: boolean
}

export default fp<AuthOptions>(async (app, options) => {
  await app.register(fastifyCookie)
  await app.register(fastifyJwt, {
    secret: options.secret,
    cookie: { cookieName: SESSION_COOKIE, signed: false },
    sign: { expiresIn: `${SESSION_DAYS}d` },
  })

  app.decorate('authenticate', async (request: FastifyRequest) => {
    try {
      await request.jwtVerify()
    } catch {
      throw new HttpError(401, 'Tu sesión venció. Volvé a ingresar.')
    }
  })

  app.decorate('startSession', async (reply: FastifyReply, userId: string) => {
    const token = await reply.jwtSign({ sub: userId })
    reply.setCookie(SESSION_COOKIE, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: options.secureCookie,
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    })
  })
})
