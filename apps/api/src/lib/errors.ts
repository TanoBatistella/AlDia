import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message)
  }
}

export const notFound = (what: string) => new HttpError(404, `No encontramos ${what}.`)

function isPgError(error: unknown): error is { code: string } {
  return typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string'
}

export function errorHandler(error: FastifyError | Error, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof HttpError) {
    return reply.code(error.statusCode).send({ message: error.message, ...error.details })
  }
  if (error instanceof ZodError) {
    const issue = error.issues[0]
    return reply.code(400).send({
      message: issue?.message ?? 'Revisá los datos ingresados.',
      field: issue?.path.join('.'),
    })
  }
  const statusCode = (error as FastifyError).statusCode
  if (statusCode === 429) {
    return reply.code(429).send({ message: 'Demasiados intentos. Esperá un minuto y probá de nuevo.' })
  }
  if (statusCode && statusCode >= 400 && statusCode < 500) {
    return reply.code(statusCode).send({ message: 'La solicitud no es válida.' })
  }
  if (isPgError(error) && error.code === '23505') {
    return reply.code(409).send({ message: 'Ya existe un registro con esos datos.' })
  }
  if (isPgError(error) && error.code === '22P02') {
    return reply.code(400).send({ message: 'El identificador no es válido.' })
  }
  request.log.error(error)
  return reply.code(500).send({ message: 'Algo salió mal. Probá de nuevo en un momento.' })
}
