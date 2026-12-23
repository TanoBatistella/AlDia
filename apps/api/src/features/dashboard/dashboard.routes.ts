import type { FastifyPluginAsync } from 'fastify'
import { monthQuery } from '../../lib/schemas.js'
import { getDashboard } from './dashboard.service.js'

export const dashboardRoutes: FastifyPluginAsync = async (app) => {
  app.get('/', async (request) => {
    const { month } = monthQuery.parse(request.query)
    return getDashboard(app.db, request.user.sub, month)
  })
}
