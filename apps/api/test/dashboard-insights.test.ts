import { describe, expect, it } from 'vitest'
import { getInsights } from '../src/features/insights/insights.service.js'
import { DEMO_USER, buildDemoMovements, seedDemo } from '../src/database/seed.js'
import { categoryId, request, signUp, useTestApp } from './helpers.js'

describe('panel', () => {
  const context = useTestApp()

  it('resume el mes, arma la serie anual y el reparto por categoría', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)
    const travel = await categoryId(context.app, session, 'Viajes')
    const supermarket = await categoryId(context.app, session, 'Supermercado')
    const salary = await categoryId(context.app, session, 'Sueldo')

    const add = (kind: string, category: string, amount: number, occurredOn: string, note = '') =>
      api.post('/api/transactions', { kind, categoryId: category, amount, occurredOn, note })
    await add('expense', travel, 600000, '2026-03-02', 'Pasajes')
    await add('expense', travel, 50000, '2026-03-05')
    await add('expense', supermarket, 80000, '2026-03-10')
    await add('income', salary, 1500000, '2026-03-01')
    await add('expense', supermarket, 70000, '2026-01-10')

    const response = await api.get('/api/dashboard?month=2026-03')
    expect(response.statusCode).toBe(200)
    const body = response.json()

    expect(body.summary).toMatchObject({
      expenseCount: 3,
      expenseTotal: 730000,
      incomeTotal: 1500000,
      balance: 770000,
      topCategory: { name: 'Viajes', total: 650000 },
      largestExpense: { amount: 600000, note: 'Pasajes' },
    })
    expect(body.monthly).toHaveLength(12)
    expect(body.monthly[0]).toEqual({ month: '2026-01', expense: 70000, income: 0 })
    expect(body.monthly[2]).toEqual({ month: '2026-03', expense: 730000, income: 1500000 })
    expect(body.byCategory.map((item: { name: string }) => item.name)).toEqual(['Viajes', 'Supermercado'])
    expect(body.recent).toHaveLength(5)
  })
})

describe('datos de ejemplo y análisis', () => {
  const context = useTestApp()

  it('genera un año de movimientos realistas y deterministas', () => {
    const movements = buildDemoMovements('2026-12-13')
    expect(movements).toEqual(buildDemoMovements('2026-12-13'))
    const months = new Set(movements.map((movement) => movement.occurredOn.slice(0, 7)))
    expect(months.size).toBe(12)
    expect(movements.every((movement) => movement.occurredOn <= '2026-12-13')).toBe(true)
    expect(movements.every((movement) => movement.amount > 0)).toBe(true)
  })

  it('detecta recurrentes, categorías que crecen y compara contra el mes anterior', async () => {
    const { userId } = await seedDemo(context.db, '2026-12-13')
    const insights = await getInsights(context.db, userId, '2026-12', '2026-12-13')

    expect(insights.isCurrentMonth).toBe(true)
    expect(insights.daysElapsed).toBe(13)
    expect(insights.totals.projection).toBeGreaterThan(insights.totals.current)
    expect(insights.totals.previousFull).toBeGreaterThan(0)

    const recurringNotes = insights.recurring.map((item) => item.note)
    expect(recurringNotes).toEqual(expect.arrayContaining(['Alquiler', 'Prepaga', 'Netflix', 'Spotify']))
    expect(recurringNotes).not.toContain('Coto')

    const growingNames = insights.growing.map((item) => item.category?.name)
    expect(growingNames).toContain('Comida afuera')

    const login = await context.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: DEMO_USER.email, password: DEMO_USER.password },
    })
    expect(login.statusCode).toBe(200)
  })
})
