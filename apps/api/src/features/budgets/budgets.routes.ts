import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { amountSchema, idSchema, monthQuery } from '../../lib/schemas.js'
import { deleteBudget, listBudgets, upsertBudget } from './budgets.service.js'

const categoryParams = z.object({ categoryId: idSchema })

const budgetSchema = z.object({
  amount: amountSchema,
  alertAt: z.coerce
    .number()
    .int()
    .min(50, { message: 'El aviso tiene que estar entre 50% y 100%.' })
    .max(100, { message: 'El aviso tiene que estar entre 50% y 100%.' })
    .default(80),
})

export const budgetsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async (request) => {
    const { month } = monthQuery.parse(request.query)
    return listBudgets(app.db, request.user.sub, month)
  })

  app.put('/:categoryId', async (request) => {
    const { categoryId } = categoryParams.parse(request.params)
    const input = budgetSchema.parse(request.body)
    return upsertBudget(app.db, request.user.sub, categoryId, input)
  })

  app.delete('/:categoryId', async (request, reply) => {
    const { categoryId } = categoryParams.parse(request.params)
    await deleteBudget(app.db, request.user.sub, categoryId)
    return reply.code(204).send()
  })
}
