import { describe, expect, it } from 'vitest'
import { categoryId, request, signUp, useTestApp } from './helpers.js'

describe('movimientos', () => {
  const context = useTestApp()

  it('crea, edita, filtra y borra movimientos', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)
    const supermarket = await categoryId(context.app, session, 'Supermercado')
    const salary = await categoryId(context.app, session, 'Sueldo')

    const created = await api.post('/api/transactions', {
      kind: 'expense',
      categoryId: supermarket,
      amount: '25300.5',
      occurredOn: '2026-11-04',
      note: 'Compra del mes',
    })
    expect(created.statusCode).toBe(201)
    expect(created.json()).toMatchObject({
      amount: 25300.5,
      occurredOn: '2026-11-04',
      category: { name: 'Supermercado' },
    })

    await api.post('/api/transactions', {
      kind: 'income',
      categoryId: salary,
      amount: 2000000,
      occurredOn: '2026-11-01',
    })

    const updated = await api.patch(`/api/transactions/${created.json().id}`, { amount: 27000, note: 'Coto' })
    expect(updated.json()).toMatchObject({ amount: 27000, note: 'Coto' })

    const expenses = await api.get('/api/transactions?kind=expense')
    expect(expenses.json()).toMatchObject({ total: 1, totals: { expense: 27000, income: 0 } })

    const searched = await api.get('/api/transactions?q=coto')
    expect(searched.json().items).toHaveLength(1)

    const byCategoryName = await api.get('/api/transactions?q=sueld')
    expect(byCategoryName.json().items[0].kind).toBe('income')

    const ranged = await api.get('/api/transactions?from=2026-11-02&to=2026-11-30')
    expect(ranged.json().total).toBe(1)

    const sorted = await api.get('/api/transactions?sort=amount_desc')
    expect(sorted.json().items[0].amount).toBe(2000000)

    const removed = await api.delete(`/api/transactions/${created.json().id}`)
    expect(removed.statusCode).toBe(204)
    expect((await api.get('/api/transactions')).json().total).toBe(1)
  })

  it('no acepta una categoría de otro tipo ni montos inválidos', async () => {
    const session = await signUp(context.app)
    const api = request(context.app, session)
    const salary = await categoryId(context.app, session, 'Sueldo')

    const wrongKind = await api.post('/api/transactions', {
      kind: 'expense',
      categoryId: salary,
      amount: 100,
      occurredOn: '2026-11-04',
    })
    expect(wrongKind.statusCode).toBe(400)
    expect(wrongKind.json().message).toBe('Elegí una categoría de gastos.')

    for (const amount of [-5, 0, 0.001]) {
      const invalid = await api.post('/api/transactions', {
        kind: 'income',
        categoryId: salary,
        amount,
        occurredOn: '2026-11-04',
      })
      expect(invalid.statusCode).toBe(400)
      expect(invalid.json().message).toBe('El monto tiene que ser mayor a cero.')
    }

    const badDate = await api.post('/api/transactions', {
      kind: 'income',
      categoryId: salary,
      amount: 5,
      occurredOn: '2026-13-40',
    })
    expect(badDate.statusCode).toBe(400)
  })

  it('aísla los datos de cada persona', async () => {
    const owner = await signUp(context.app, 'Dueña')
    const intruder = await signUp(context.app, 'Intrusa')
    const ownerApi = request(context.app, owner)
    const intruderApi = request(context.app, intruder)
    const supermarket = await categoryId(context.app, owner, 'Supermercado')

    const created = await ownerApi.post('/api/transactions', {
      kind: 'expense',
      categoryId: supermarket,
      amount: 1000,
      occurredOn: '2026-11-04',
    })
    const id = created.json().id

    expect((await intruderApi.get('/api/transactions')).json().total).toBe(0)
    expect((await intruderApi.get(`/api/transactions/${id}`)).statusCode).toBe(404)
    expect((await intruderApi.patch(`/api/transactions/${id}`, { amount: 1 })).statusCode).toBe(404)
    expect((await intruderApi.delete(`/api/transactions/${id}`)).statusCode).toBe(404)
    expect((await intruderApi.patch(`/api/categories/${supermarket}`, { name: 'Mía' })).statusCode).toBe(404)

    const usingForeignCategory = await intruderApi.post('/api/transactions', {
      kind: 'expense',
      categoryId: supermarket,
      amount: 1000,
      occurredOn: '2026-11-04',
    })
    expect(usingForeignCategory.statusCode).toBe(404)
    expect((await ownerApi.get(`/api/transactions/${id}`)).json().amount).toBe(1000)
  })
})
