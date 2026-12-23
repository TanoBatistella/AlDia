import { describe, expect, it } from 'vitest'
import { categoryId, request, signUp, useTestApp } from './helpers.js'

describe('categorías', () => {
  const context = useTestApp()

  it('crea, renombra y evita nombres repetidos', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)

    const created = await api.post('/api/categories', {
      kind: 'expense',
      name: 'Gimnasio',
      color: '#10B981',
      icon: 'dumbbell',
    })
    expect(created.statusCode).toBe(201)
    expect(created.json()).toMatchObject({ name: 'Gimnasio', color: '#10b981', transactionCount: 0 })

    const duplicated = await api.post('/api/categories', {
      kind: 'expense',
      name: 'gimnasio',
      color: '#10b981',
      icon: 'dumbbell',
    })
    expect(duplicated.statusCode).toBe(409)

    const renamed = await api.patch(`/api/categories/${created.json().id}`, { name: 'Deportes' })
    expect(renamed.json().name).toBe('Deportes')

    const badIcon = await api.post('/api/categories', { kind: 'expense', name: 'X', color: '#000000', icon: 'nope' })
    expect(badIcon.statusCode).toBe(400)
  })

  it('pide mover los movimientos antes de borrar una categoría usada', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)
    const eatingOut = await categoryId(context.app, session, 'Comida afuera')
    const supermarket = await categoryId(context.app, session, 'Supermercado')
    const salary = await categoryId(context.app, session, 'Sueldo')

    await api.post('/api/transactions', {
      kind: 'expense',
      categoryId: eatingOut,
      amount: 9000,
      occurredOn: '2026-11-10',
    })

    const blocked = await api.delete(`/api/categories/${eatingOut}`)
    expect(blocked.statusCode).toBe(409)
    expect(blocked.json().transactionCount).toBe(1)

    const wrongKind = await api.delete(`/api/categories/${eatingOut}?moveTo=${salary}`)
    expect(wrongKind.statusCode).toBe(400)

    const moved = await api.delete(`/api/categories/${eatingOut}?moveTo=${supermarket}`)
    expect(moved.statusCode).toBe(204)
    const list = await api.get('/api/transactions')
    expect(list.json().items[0].category.name).toBe('Supermercado')
  })
})

describe('presupuestos', () => {
  const context = useTestApp()

  it('calcula el avance del mes y marca las alertas', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)
    const supermarket = await categoryId(context.app, session, 'Supermercado')
    const eatingOut = await categoryId(context.app, session, 'Comida afuera')
    const transport = await categoryId(context.app, session, 'Transporte')
    const salary = await categoryId(context.app, session, 'Sueldo')

    expect((await api.put(`/api/budgets/${supermarket}`, { amount: 100000, alertAt: 80 })).statusCode).toBe(200)
    await api.put(`/api/budgets/${eatingOut}`, { amount: 50000 })
    await api.put(`/api/budgets/${transport}`, { amount: 40000, alertAt: 90 })
    expect((await api.put(`/api/budgets/${salary}`, { amount: 1000 })).statusCode).toBe(400)
    expect((await api.put(`/api/budgets/${transport}`, { amount: 1000, alertAt: 20 })).statusCode).toBe(400)

    const spend = (category: string, amount: number, occurredOn = '2026-10-15') =>
      api.post('/api/transactions', { kind: 'expense', categoryId: category, amount, occurredOn })
    await spend(supermarket, 85000)
    await spend(eatingOut, 62000)
    await spend(transport, 10000)
    await spend(transport, 90000, '2026-09-15')

    const response = await api.get('/api/budgets?month=2026-10')
    const body = response.json()
    const line = (id: string) => body.items.find((item: { categoryId: string }) => item.categoryId === id)

    expect(line(supermarket)).toMatchObject({ spent: 85000, percent: 85, status: 'warning', remaining: 15000 })
    expect(line(eatingOut)).toMatchObject({ spent: 62000, status: 'over', remaining: -12000 })
    expect(line(eatingOut).budget.alertAt).toBe(80)
    expect(line(transport)).toMatchObject({ spent: 10000, status: 'ok' })
    expect(body.alerts).toHaveLength(2)
    expect(body.totals).toEqual({ budgeted: 190000, spent: 157000 })

    expect((await api.delete(`/api/budgets/${transport}`)).statusCode).toBe(204)
    const after = await api.get('/api/budgets?month=2026-10')
    expect(after.json().items.find((item: { categoryId: string }) => item.categoryId === transport).budget).toBeNull()

    expect((await api.get('/api/budgets?month=2026-13')).statusCode).toBe(400)
  })
})
