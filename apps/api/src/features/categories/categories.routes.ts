import type { FastifyPluginAsync } from 'fastify'
import { idParams } from '../../lib/schemas.js'
import { createCategorySchema, deleteCategoryQuery, updateCategorySchema } from './categories.schemas.js'
import { createCategory, deleteCategory, listCategories, updateCategory } from './categories.service.js'

export const categoriesRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async (request) => listCategories(app.db, request.user.sub))

  app.post('/', async (request, reply) => {
    const input = createCategorySchema.parse(request.body)
    const category = await createCategory(app.db, request.user.sub, input)
    return reply.code(201).send(category)
  })

  app.patch('/:id', async (request) => {
    const { id } = idParams.parse(request.params)
    const input = updateCategorySchema.parse(request.body)
    return updateCategory(app.db, request.user.sub, id, input)
  })

  app.delete('/:id', async (request, reply) => {
    const { id } = idParams.parse(request.params)
    const { moveTo } = deleteCategoryQuery.parse(request.query)
    await deleteCategory(app.db, request.user.sub, id, moveTo)
    return reply.code(204).send()
  })
}
