import type { FastifyPluginAsync } from 'fastify'
import { idParams } from '../../lib/schemas.js'
import {
  createTransactionSchema,
  listTransactionsQuery,
  updateTransactionSchema,
} from './transactions.schemas.js'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from './transactions.service.js'

export const transactionsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async (request) => listTransactions(app.db, request.user.sub, listTransactionsQuery.parse(request.query)))

  app.get('/:id', async (request) => {
    const { id } = idParams.parse(request.params)
    return getTransaction(app.db, request.user.sub, id)
  })

  app.post('/', async (request, reply) => {
    const input = createTransactionSchema.parse(request.body)
    const transaction = await createTransaction(app.db, request.user.sub, input)
    return reply.code(201).send(transaction)
  })

  app.patch('/:id', async (request) => {
    const { id } = idParams.parse(request.params)
    const input = updateTransactionSchema.parse(request.body)
    return updateTransaction(app.db, request.user.sub, id, input)
  })

  app.delete('/:id', async (request, reply) => {
    const { id } = idParams.parse(request.params)
    await deleteTransaction(app.db, request.user.sub, id)
    return reply.code(204).send()
  })
}
