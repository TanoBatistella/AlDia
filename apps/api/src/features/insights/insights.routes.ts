import type { FastifyPluginAsync } from 'fastify'
import { monthQuery } from '../../lib/schemas.js'
import { getInsights } from './insights.service.js'

export const insightsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async (request) => {
    const { month } = monthQuery.parse(request.query)
    return getInsights(app.db, request.user.sub, month)
  })
}
